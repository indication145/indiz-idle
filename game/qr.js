// QR พร้อมเพย์ที่ใส่ยอดเงินให้แล้ว (มาตรฐาน Thai QR / EMVCo) สร้างในเครื่อง ไม่ส่งเลขไปเว็บอื่น  เลขพร้อมเพย์มาจากเซิร์ฟเวอร์ (ตั้งในหน้าแอดมิน) ห้ามเขียนไว้ในไฟล์นี้
(() => {
  const tag = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const crc = s => { let c = 0xffff; for (const ch of s) { c ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  // เบอร์มือถือ 10 หลัก, เลขบัตรประชาชนหรือเลขผู้เสียภาษี 13 หลัก, e-Wallet 15 หลัก  ผิดรูปแบบ = ''
  const clean = id => { const d = String(id || '').replace(/[\s-]/g, ''); return /^(0\d{9}|\d{13}|\d{15})$/.test(d) ? d : ''; };
  function text(id, baht) {
    const d = clean(id); if (!d || !(baht > 0)) throw new Error('เลขพร้อมเพย์หรือยอดไม่ถูกต้อง');
    const who = d.length === 10 ? tag('01', '0066' + d.slice(1)) : tag(d.length === 13 ? '02' : '03', d);
    const s = tag('00', '01') + tag('01', '12') + tag('29', tag('00', 'A000000677010111') + who) + tag('58', 'TH') + tag('53', '764') + tag('54', Number(baht).toFixed(2)) + '6304'; return s + crc(s);
  }
  // ตาราง QR รุ่น 6 ระดับ M (41x41 ใส่ได้ 106 ตัวอักษร พอสำหรับพร้อมเพย์ทุกแบบ) แบบบัง 0
  const N = 41, DATA = 27, EC = 16, BLOCKS = 4, EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0; let gen = [1]; for (let i = 0; i < EC; i++) { const g = [...gen, 0]; gen.forEach((c, j) => { g[j + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const ecc = d => { const r = [...d, ...Array(EC).fill(0)]; for (let i = 0; i < d.length; i++) { const k = r[i]; gen.forEach((g, j) => { r[i + j] ^= mul(g, k); }); } return r.slice(d.length); };
  function grid(s) {
    if (s.length > 106) throw new Error('ข้อความยาวเกิน'); let bits = '0100' + s.length.toString(2).padStart(8, '0') + [...s].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join('') + '0000';
    const all = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let i = 0; all.length < DATA * BLOCKS; i++) all.push(i % 2 ? 0x11 : 0xec);
    const d = Array.from({ length: BLOCKS }, (_, i) => all.slice(i * DATA, (i + 1) * DATA)), e = d.map(ecc), out = []; for (let i = 0; i < DATA; i++) for (const b of d) out.push(b[i]); for (let i = 0; i < EC; i++) for (const b of e) out.push(b[i]);
    bits = out.map(b => b.toString(2).padStart(8, '0')).join('');
    const m = Array.from({ length: N }, () => Array(N).fill(null)), put = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = !!v; };
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, r !== 2 && r !== 4); }
    for (let i = 8; i < N - 8; i++) { m[6][i] = m[i][6] = i % 2 === 0; }
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(34 + x, 34 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    const f = 0b101010000010010, bit = i => f >> i & 1; // ระดับ M แบบบัง 0
    for (let i = 0; i < 15; i++) { const v = bit(i); if (i < 6) put(8, i, v); else if (i < 8) put(8, i + 1, v); else if (i === 8) put(7, 8, v); else put(14 - i, 8, v); if (i < 8) put(N - 1 - i, 8, v); else put(8, N - 15 + i, v); } put(8, N - 8, 1);
    let k = 0; for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let i = 0; i < N; i++) { const y = up ? N - 1 - i : i; for (const c of [x, x - 1]) if (m[y][c] === null) m[y][c] = (bits[k++] === '1') !== ((y + c) % 2 === 0); } }
    return m;
  }
  // รูปพร้อมยอดและชื่อบัญชีใต้ QR ให้ผู้เล่นบันทึกไปเปิดในแอปธนาคาร
  function image(id, baht, name = '') {
    const m = grid(text(id, baht)), u = 14, q = 4, w = (N + q * 2) * u, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = w + 104;
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; m.forEach((r, j) => r.forEach((v, i) => { if (v) x.fillRect((i + q) * u, (j + q) * u, u, u); }));
    x.textAlign = 'center'; x.fillStyle = '#123a6b'; x.font = 'bold 42px sans-serif'; x.fillText(`พร้อมเพย์ ฿${Number(baht).toFixed(2)}`, w / 2, w + 18, w - 60); x.fillStyle = '#333'; x.font = '30px sans-serif'; x.fillText(name, w / 2, w + 68, w - 60);
    return c.toDataURL('image/png');
  }
  const PromptPay = { clean, text, grid, image }; if (typeof module === 'object') module.exports = PromptPay; else window.PromptPay = PromptPay;
})();
