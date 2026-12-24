// เซิร์ฟเวอร์ของ Indiz Idle: เสิร์ฟไฟล์เกม + ขายแพ็กผ่านพร้อมเพย์ (Stripe Checkout)
// ไม่ต้องติดตั้งแพ็กเกจเพิ่ม ใช้ Node 22.13 ขึ้นไป   วิธีตั้งค่าอยู่ใน README.md
//
// หลักการ: ราคามาจาก DATA.shop ฝั่งนี้เท่านั้น และให้ของเฉพาะรายการที่ถาม Stripe แล้วว่าจ่ายครบจริง
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const SHOP = require('../game/core.js').DATA.shop;

const GAME = path.resolve(__dirname, '../game');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
class Bad extends Error { constructor(code, msg) { super(msg); this.code = code; } }

function createApp({ key = '', publicUrl = '', dbFile, stripe = 'https://api.stripe.com' }) {
  if (key && !/^(sk|rk)_(test|live)_/.test(key)) throw new Error('STRIPE_SECRET_KEY ไม่ถูกต้อง ต้องขึ้นต้นด้วย sk_test_ หรือ sk_live_');
  const live = /_live_/.test(key); publicUrl = publicUrl.replace(/\/+$/, '');
  if (key && !/^https?:\/\//.test(publicUrl)) throw new Error('ต้องตั้ง PUBLIC_URL เป็นที่อยู่เว็บเกม');
  if (live && !publicUrl.startsWith('https://')) throw new Error('คีย์จริงต้องใช้กับ PUBLIC_URL ที่เป็น https เท่านั้น');

  const db = new DatabaseSync(dbFile);
  // สถานะ: pending รอจ่าย -> paid จ่ายแล้วรอเกมรับของ -> done เกมรับแล้ว   หรือ dead หมดอายุ/สร้างไม่สำเร็จ
  db.exec(`PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, player TEXT NOT NULL, item TEXT NOT NULL, satang INTEGER NOT NULL,
    session TEXT, state TEXT NOT NULL, created INTEGER NOT NULL, paid INTEGER, checked INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS orders_player ON orders (player, state);`);
  const q = {
    add: db.prepare("INSERT INTO orders (id, player, item, satang, state, created) VALUES (?, ?, ?, ?, 'pending', ?)"),
    session: db.prepare('UPDATE orders SET session = ? WHERE id = ?'),
    dead: db.prepare("UPDATE orders SET state = 'dead' WHERE id = ? AND state = 'pending'"),
    paid: db.prepare("UPDATE orders SET state = 'paid', paid = ? WHERE id = ? AND state = 'pending'"),
    done: db.prepare("UPDATE orders SET state = 'done' WHERE id = ? AND player = ? AND state = 'paid'"),
    checked: db.prepare('UPDATE orders SET checked = ? WHERE id = ?'),
    of: db.prepare('SELECT * FROM orders WHERE player = ? AND state = ? ORDER BY created'),
    owned: db.prepare("SELECT 1 FROM orders WHERE player = ? AND item = ? AND state IN ('paid', 'done')"),
  };

  async function api(route, form, idem) {
    const r = await fetch(stripe + route, {
      method: form ? 'POST' : 'GET', signal: AbortSignal.timeout(15000), body: form && new URLSearchParams(form),
      headers: Object.assign({ Authorization: 'Bearer ' + key }, idem && { 'Idempotency-Key': idem }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Stripe ${r.status}: ${(j.error && j.error.message) || 'ไม่ทราบสาเหตุ'}`);
    return j;
  }

  // ถาม Stripe ว่ารายการที่ค้างจ่ายแล้วหรือยัง (รายการเดิมถามไม่ถี่กว่าทุก 2 วินาที)
  async function sync(player) {
    for (const o of q.of.all(player, 'pending')) {
      if (!o.session) { if (Date.now() - o.created > 3600e3) q.dead.run(o.id); continue; }
      if (Date.now() - o.checked < 2000) continue;
      q.checked.run(Date.now(), o.id);
      try {
        const s = await api('/v1/checkout/sessions/' + encodeURIComponent(o.session));
        if (s.payment_status === 'paid') {
          if (s.client_reference_id === o.id && s.currency === 'thb' && s.amount_total === o.satang) q.paid.run(Date.now(), o.id);
          else console.error('ยอดหรือเลขรายการไม่ตรง ต้องตรวจเอง:', o.id);
        } else if (s.status === 'expired') q.dead.run(o.id);
      } catch (e) { console.error('เช็กรายการไม่สำเร็จ', o.id, e.message); }
    }
  }

  const API = {
    config: async () => ({ enabled: !!key, test: !live }),
    async checkout(player, body) {
      const p = SHOP.find(p => p.id === body.item); if (!p) throw new Bad(400, 'ไม่มีสินค้านี้');
      await sync(player);
      if (p.once && q.owned.get(player, p.id)) throw new Bad(409, 'ซื้อแพ็กนี้ไปแล้ว');
      const id = 'ord_' + crypto.randomUUID(); q.add.run(id, player, p.id, p.baht * 100, Date.now());
      try {
        const s = await api('/v1/checkout/sessions', {
          mode: 'payment', 'payment_method_types[0]': 'promptpay', locale: 'th', client_reference_id: id,
          'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'thb',
          'line_items[0][price_data][unit_amount]': String(p.baht * 100), 'line_items[0][price_data][product_data][name]': `Indiz Idle: ${p.name}`,
          success_url: publicUrl + '/?paid=1', cancel_url: publicUrl + '/?paid=0',
        }, id);
        q.session.run(s.id, id); return { url: s.url };
      } catch (e) { q.dead.run(id); console.error('สร้างรายการไม่สำเร็จ', e.message); throw new Bad(502, 'ระบบชำระเงินขัดข้อง'); }
    },
    async orders(player) {
      await sync(player);
      return { orders: q.of.all(player, 'paid').map(o => ({ id: o.id, item: o.item })), pending: q.of.all(player, 'pending').filter(o => o.session).length };
    },
    async ack(player, body) { for (const id of Array.isArray(body.ids) ? body.ids.slice(0, 100) : []) q.done.run(String(id), player); return { ok: true }; },
  };

  // จำกัดการสร้างรายการ: 10 ครั้งต่อ 10 นาทีต่อผู้เล่น
  const hits = new Map(); setInterval(() => hits.clear(), 600e3).unref();
  const limit = player => { const n = (hits.get(player) || 0) + 1; hits.set(player, n); if (n > 10) throw new Bad(429, 'ลองบ่อยเกินไป รอสักครู่'); };

  const readBody = req => new Promise((ok, no) => {
    let s = ''; req.setEncoding('utf8'); req.on('error', no);
    req.on('data', d => { s += d; if (s.length > 10000) { no(new Bad(413, 'ข้อมูลใหญ่เกินไป')); req.pause(); } });
    req.on('end', () => { try { const j = JSON.parse(s || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch (e) { no(new Bad(400, 'ข้อมูลไม่ถูกต้อง')); } });
  });
  async function handleApi(name, req) {
    if (!Object.hasOwn(API, name)) throw new Bad(404, 'ไม่พบ');
    if (name === 'config') return API.config();
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad(405, 'เรียกไม่ถูกวิธี');
    if (!key) throw new Bad(503, 'ร้านค้ายังไม่เปิดขาย');
    const body = await readBody(req);
    if (!/^[0-9a-f]{32}$/.test(body.player || '')) throw new Bad(400, 'รหัสผู้เล่นไม่ถูกต้อง');
    const player = sha(body.player); if (name === 'checkout') limit(player); // เก็บเฉพาะค่าแฮช
    return API[name](player, body);
  }

  const server = http.createServer(async (req, res) => {
    const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Cache-Control': type.startsWith('application/json') ? 'no-store' : 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : data); };
    let url; try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { return send(400, 'text/plain', 'bad request'); }
    if (url.startsWith('/api/shop/')) {
      try { return send(200, 'application/json', JSON.stringify(await handleApi(url.slice(10), req))); }
      catch (e) { if (!(e instanceof Bad)) console.error(e); return send(e.code > 99 ? e.code : 500, 'application/json', JSON.stringify({ error: e instanceof Bad ? e.message : 'เซิร์ฟเวอร์ขัดข้อง' })); }
    }
    const file = path.resolve(GAME, '.' + (url === '/' ? '/index.html' : url)), type = MIME[path.extname(file)];
    if (!['GET', 'HEAD'].includes(req.method) || !file.startsWith(GAME + path.sep) || !type) return send(404, 'text/plain', 'not found');
    fs.readFile(file, (e, d) => e ? send(404, 'text/plain', 'not found') : send(200, type, d));
  });
  server.on('close', () => db.close());
  return server;
}
module.exports = { createApp };

if (require.main === module) {
  const e = process.env, dir = e.DATA_DIR || path.join(__dirname, 'data'); fs.mkdirSync(dir, { recursive: true });
  const port = +e.PORT || 8080;
  createApp({ key: e.STRIPE_SECRET_KEY, publicUrl: e.PUBLIC_URL, dbFile: path.join(dir, 'orders.db') })
    .listen(port, () => console.log(`เปิดเกมที่ http://localhost:${port}  ร้านค้า: ${!e.STRIPE_SECRET_KEY ? 'ปิด (ยังไม่ใส่คีย์)' : /_live_/.test(e.STRIPE_SECRET_KEY) ? 'รับเงินจริง' : 'โหมดทดสอบของ Stripe'}`));
}
