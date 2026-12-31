// เซิร์ฟเวอร์ของ Indiz Idle: เสิร์ฟไฟล์เกม + สมาชิก CBT (อีเมลอย่างเดียว เก็บเซฟ) + ขายแพ็กผ่านพร้อมเพย์ (Stripe Checkout)
// ไม่ต้องติดตั้งแพ็กเกจเพิ่ม ใช้ Node 22.13 ขึ้นไป   วิธีตั้งค่าอยู่ใน README.md
//
// หลักการ: ราคามาจาก DATA.shop ฝั่งนี้เท่านั้น และให้ของเฉพาะรายการที่ถาม Stripe แล้วว่าจ่ายครบจริง
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { DATA: { shop: SHOP }, cleanSave } = require('../game/core.js');

const GAME = path.resolve(__dirname, '../game');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const faceFrame = s => { const k = s.frame ?? 'plus', t = Date.now(); return k === 'ny2027' && (s.frames || []).includes(k) ? k : !k || !(s.shop.until > t) ? '' : k === 'plus' && s.shop.plus > t ? 'plus' : 'vip'; }; // กรอบรูปที่ใส่อยู่ ตรงกับ game.frame()
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
class Bad extends Error { constructor(code, msg) { super(msg); this.code = code; } }

function createApp({ key = '', publicUrl = '', dbFile, stripe = 'https://api.stripe.com', origin = '', trustProxy = false, ipHeader = '' }) {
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
  // สมาชิก: token เก็บเป็นแฮช มีได้ทีละเครื่อง   backups = เซฟเก่าไม่เกิน 5 ชุดต่อคน + รายวัน (day) 7 วัน ใช้กู้เมื่อโดนคนอื่นเข้า
  db.exec(`CREATE TABLE IF NOT EXISTS members (email TEXT PRIMARY KEY, token TEXT UNIQUE, save TEXT, best INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS backups (id INTEGER PRIMARY KEY, email TEXT NOT NULL, save TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS backups_email ON backups (email); CREATE INDEX IF NOT EXISTS members_best ON members (best, seen);`);
  if (!db.prepare('PRAGMA table_info(backups)').all().some(c => c.name === 'day')) db.exec('ALTER TABLE backups ADD COLUMN day TEXT'); db.exec('CREATE UNIQUE INDEX IF NOT EXISTS backups_day ON backups (email, day)');
  const m = {
    get: db.prepare('SELECT * FROM members WHERE email = ?'), by: db.prepare('SELECT * FROM members WHERE token = ?'),
    add: db.prepare('INSERT INTO members (email, token, created, seen) VALUES (?, ?, ?, ?)'),
    token: db.prepare('UPDATE members SET token = ?, seen = ? WHERE email = ?'),
    save: db.prepare('UPDATE members SET save = ?, best = ?, seen = ? WHERE email = ?'),
    keep: db.prepare('INSERT INTO backups (email, save, at) VALUES (?, ?, ?)'),
    trim: db.prepare('DELETE FROM backups WHERE email = ? AND day IS NULL AND id NOT IN (SELECT id FROM backups WHERE email = ? AND day IS NULL ORDER BY id DESC LIMIT 5)'),
    keepDay: db.prepare('INSERT OR IGNORE INTO backups (email, save, at, day) VALUES (?, ?, ?, ?)'),
    trimDay: db.prepare('DELETE FROM backups WHERE email = ? AND day IS NOT NULL AND id NOT IN (SELECT id FROM backups WHERE email = ? AND day IS NOT NULL ORDER BY day DESC LIMIT 7)'),
    // ผู้เล่นบนแผนที่: k = ลำดับในด่าน (เล่นล่าสุดก่อน) n = จำนวนคนที่ถึงด่านนั้น
    map: db.prepare('SELECT * FROM (SELECT email, save, best, seen, count(*) OVER (PARTITION BY best) n, row_number() OVER (PARTITION BY best ORDER BY seen DESC) k FROM members WHERE save IS NOT NULL AND best BETWEEN ? AND ?) WHERE k <= ? ORDER BY best DESC, seen DESC LIMIT ?'),
    last: db.prepare('SELECT save FROM backups WHERE email = ? ORDER BY id DESC LIMIT 1'),
  };
  const backup = u => { const l = m.last.get(u.email); if (!u.save || l && l.save === u.save) return; m.keep.run(u.email, u.save, Date.now()); m.trim.run(u.email, u.email); };
  // ก่อนเซฟแรกของวัน (เวลาไทย) เก็บของเดิมไว้ 1 ชุด ดันทิ้งในวันเดียวไม่ได้ (เหมือน indiz.daily ใน supabase/setup.sql)
  const daily = u => { if (u.save && m.keepDay.run(u.email, u.save, Date.now(), new Date(Date.now() + 252e5).toISOString().slice(0, 10)).changes) m.trimDay.run(u.email, u.email); };
  const auth = body => { const u = /^[0-9a-f]{64}$/.test(body.token || '') && m.by.get(sha(body.token)); if (!u) throw new Bad(401, 'บัญชีนี้ถูกเปิดที่เครื่องอื่น'); return u; };
  const MEMBER = {
    async join(body, ip) {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) throw new Bad(400, 'รูปแบบอีเมลไม่ถูกต้อง');
      limit('ip:' + ip, 60); limit('mail:' + email, 10);
      const u = m.get.get(email), token = crypto.randomBytes(32).toString('hex'), now = Date.now();
      if (u) { backup(u); m.token.run(sha(token), now, email); } else m.add.run(email, sha(token), now, now);
      return { email, token, isNew: !u, save: u && u.save ? JSON.parse(u.save) : null };
    },
    async save(body) {
      const u = auth(body); limit('save:' + u.email, 200);
      const s = cleanSave(body.save); if (!s || !Object.keys(s.heroes).length) throw new Bad(400, 'เซฟไม่ถูกต้อง'); s.shop.player = '';
      daily(u); if (s.best < u.best) backup(u); // เริ่มใหม่หรือใช้เซฟที่ด้อยกว่า: เก็บของเดิมไว้ก่อน
      m.save.run(JSON.stringify(s), s.best, Date.now(), u.email); return { ok: true, now: Date.now() };
    },
    // page = บท (นับจาก 0) ได้ไม่เกิน 10 คนต่อด่าน  page = null ได้ 50 อันดับที่ไปไกลสุด  ส่งเฉพาะช่องด้านล่าง ห้ามส่งอีเมล
    async map(body) {
      const u = auth(body), all = body.page == null, p = Math.min(99999, Math.max(0, Math.floor(+body.page) || 0)); limit('map:' + u.email, 200);
      const l = all ? m.map.all(1, 999999, 50, 50) : m.map.all(p * 10 + 1, p * 10 + 10, 10, 100);
      return { list: l.map(r => { const s = JSON.parse(r.save), icon = s.icon || s.team[0] || '', team = (s.teams[s.teamNo] || []).length ? s.teams[s.teamNo] : s.team; return { team: team.map(id => ({ id, star: s.heroes[id].star, lv: s.heroes[id].lv, runes: s.runes.list.filter(r => r.by === id).map(r => [r.at, r.set, r.star, r.lv]) })), name: s.name || '', icon, frame: faceFrame(s), star: (s.heroes[icon] || {}).star || 0, kills: s.kills, best: r.best, n: r.n, me: r.email === u.email }; }) };
    },
    async leave(body) { m.token.run(null, Date.now(), auth(body).email); return { ok: true }; },
  };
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
      headers: Object.assign({ Authorization: 'Bearer ' + key, 'Stripe-Version': '2026-09-30.endive' }, idem && { 'Idempotency-Key': idem }),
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
          mode: 'payment', 'allowed_payment_method_types[0]': 'promptpay', locale: 'th', client_reference_id: id,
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

  // จำกัดจำนวนครั้งต่อ 10 นาที
  const hits = new Map(); setInterval(() => hits.clear(), 600e3).unref();
  const limit = (k, max = 10) => { const n = (hits.get(k) || 0) + 1; hits.set(k, n); if (n > max) throw new Bad(429, 'ลองบ่อยเกินไป รอสักครู่'); };

  const readBody = (req, max = 10000) => new Promise((ok, no) => {
    let s = ''; req.setEncoding('utf8'); req.on('error', no);
    req.on('data', d => { s += d; if (s.length > max) { no(new Bad(413, 'ข้อมูลใหญ่เกินไป')); req.pause(); } });
    req.on('end', () => { try { const j = JSON.parse(s || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch (e) { no(new Bad(400, 'ข้อมูลไม่ถูกต้อง')); } });
  });
  async function handleMember(name, req) {
    if (name === 'config') return { open: true, now: Date.now() };
    if (!Object.hasOwn(MEMBER, name)) throw new Bad(404, 'ไม่พบ');
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad(405, 'เรียกไม่ถูกวิธี');
    const fwd = trustProxy && String(ipHeader && req.headers[ipHeader] || req.headers['x-forwarded-for'] || '').split(',').pop().trim();
    return MEMBER[name](await readBody(req, 300000), fwd || req.socket.remoteAddress);
  }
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
    let cors = {}; const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Cache-Control': type.startsWith('application/json') ? 'no-store' : 'no-cache', ...cors });  res.end(req.method === 'HEAD' ? undefined : data); };
    let url; if (origin && req.url.startsWith('/api/')) { cors = { Vary: 'Origin' }; if (req.headers.origin === origin) Object.assign(cors, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '600' }); if (req.method === 'OPTIONS') return send(204, 'text/plain'); }
    try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { return send(400, 'text/plain', 'bad request'); }
    const part = /^\/api\/(shop|member)\/(.*)$/.exec(url);
    if (part) {
      try { return send(200, 'application/json', JSON.stringify(await (part[1] === 'shop' ? handleApi : handleMember)(part[2], req))); }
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
  if (/_live_/.test(e.STRIPE_SECRET_KEY)) console.warn('คำเตือน: กำลังรับเงินจริงขณะที่บัญชีสมาชิกยังไม่มีรหัสผ่านหรือยืนยันอีเมล');
  createApp({ key: e.STRIPE_SECRET_KEY, publicUrl: e.PUBLIC_URL, origin: (e.GAME_ORIGIN || '').replace(/\/+$/, ''), trustProxy: e.TRUST_PROXY === '1', ipHeader: (e.IP_HEADER || '').toLowerCase(), dbFile: path.join(dir, 'orders.db') })
    .listen(port, () => console.log(`เปิดเกมที่ http://localhost:${port}  ร้านค้า: ${!e.STRIPE_SECRET_KEY ? 'ปิด (ยังไม่ใส่คีย์)' : /_live_/.test(e.STRIPE_SECRET_KEY) ? 'รับเงินจริง' : 'โหมดทดสอบของ Stripe'}`));
}
