// รวมเสียงตัวอย่างในรายการ game/admin/sounds.js เป็นไฟล์เข้ารหัส game/admin/snd_<ส่วน>.bin ให้ฟังในหน้าแอดมิน: node sprites/sounds/make_admin.js [ส่วน] (ไม่ใส่ = ทุกส่วน ใส่เฉพาะส่วนที่แก้ จะได้ไม่เปลี่ยนไฟล์อื่น)
// ต้นฉบับ .wav อยู่ใน eleven/ และกุญแจอยู่ใน .sound_key ทั้งสองอย่างอยู่ในเครื่องผู้ใช้เท่านั้น ห้าม commit  กุญแจหาย = ลบไฟล์แล้วรันใหม่ และใส่กุญแจใหม่ในฐานข้อมูล
// node sprites/sounds/make_admin.js key = แสดงคำสั่ง SQL สำหรับใส่กุญแจใน Supabase
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { PARTS, files } = require('../../game/admin/sounds.js'), KEY = path.join(__dirname, '.sound_key');
if (!fs.existsSync(KEY)) fs.writeFileSync(KEY, crypto.randomBytes(32).toString('hex')); const key = fs.readFileSync(KEY, 'utf8').trim();
if (process.argv[2] === 'key') { console.log(`insert into indiz.sound_key (k) values ('${key}') on conflict (one) do update set k = excluded.k;`); process.exit(); }
function wav(f) { // 16 บิต -> ช่องเดียว
  const b = fs.readFileSync(path.join(__dirname, 'eleven', f + '.wav')); let ch, rate, bits, d; for (let i = 12; i + 8 <= b.length;) { const id = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4); if (id === 'fmt ') { ch = b.readUInt16LE(i + 10); rate = b.readUInt32LE(i + 12); bits = b.readUInt16LE(i + 22); } if (id === 'data') d = b.subarray(i + 8, i + 8 + n); i += 8 + n + n % 2; }
  if (bits !== 16) throw new Error(f + ' ต้องเป็น 16 บิต'); const x = new Float64Array(Math.floor(d.length / 2 / ch)); for (let i = 0; i < x.length; i++) { for (let c = 0; c < ch; c++) x[i] += d.readInt16LE((i * ch + c) * 2) / 32768 / ch; } return { rate, x };
}
const only = process.argv.slice(2); for (const p of PARTS.filter(p => !only.length || only.includes(p.id))) {
  const head = {}, pcm = []; let at = 0;
  for (const f of files(p)) { // ดังเท่ากันทุกแบบ และเท่ากับในเกม: ช่วง .05 วิที่ดังสุด = .1 ยอดไม่เกิน .9
    const { rate, x } = wav(f), w = rate / 20 | 0; let m = 0, pk = 0; for (let i = 0; i < x.length; i += w) { let e = 0, n = Math.min(w, x.length - i); for (let j = 0; j < n; j++) e += x[i + j] ** 2; m = Math.max(m, Math.sqrt(e / n)); } for (const v of x) pk = Math.max(pk, Math.abs(v));
    let end = x.length; const g = Math.min(.1 / m, .9 / pk); while (end && Math.abs(x[end - 1] * g) < .001) end--; const o = Buffer.alloc(end * 2); for (let i = 0; i < end; i++) o.writeInt16LE(Math.round(x[i] * g * 32767), i * 2); head[f] = [rate, at, end]; at += end; pcm.push(o);
  }
  const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv), out = Buffer.concat([iv, c.update(Buffer.concat([n, h, ...pcm])), c.final(), c.getAuthTag()]);
  fs.writeFileSync(path.join(__dirname, '../../game/admin', `snd_${p.id}.bin`), out); console.log(p.id, Object.keys(head).length, 'เสียง', out.length >> 10, 'KB');
}
