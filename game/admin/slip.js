// อ่าน QR มุมสลิป: เลขรายการ ธนาคาร และเวลาโอน (ผู้ใช้กำหนด 2026-12-27: โค้ดช่วยอ่าน แอดมินกดอนุมัติเอง)
// QR ในสลิปไม่มียอดเงิน และปลอมได้ จึงใช้ "เตือน" กับกันเลขซ้ำเท่านั้น ห้ามใช้อนุมัติอัตโนมัติ
(() => {
  const BANK = { '002': 'กรุงเทพ', '004': 'กสิกรไทย', '006': 'กรุงไทย', '011': 'ทีทีบี', '014': 'ไทยพาณิชย์', '022': 'ซีไอเอ็มบี', '024': 'ยูโอบี', '025': 'กรุงศรีฯ', '030': 'ออมสิน', '033': 'ธอส.', '034': 'ธ.ก.ส.', '067': 'ทิสโก้', '069': 'เกียรตินาคินภัทร', '073': 'แลนด์ แอนด์ เฮ้าส์' };
  const crc = s => { let c = 0xffff; for (const ch of s) { c ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  const tags = s => { const r = {}; for (let i = 0; i < s.length;) { const n = +s.slice(i + 2, i + 4), v = s.slice(i + 4, i + 4 + n); if (!/^\d{4}$/.test(s.slice(i, i + 4)) || v.length !== n) return {}; r[s.slice(i, i + 2)] = v; i += 4 + n; } return r; };
  // ข้อความใน QR > 'ธนาคาร:เลขรายการ'  ไม่ใช่ QR ของสลิปหรือเลขตรวจทานผิด = ''
  function parse(text) {
    const t = tags(String(text || '')), a = tags(t['00'] || ''); if (a['00'] !== '000001' || !/^\d{3}$/.test(a['01'] || '') || !/^[A-Za-z0-9]{8,40}$/.test(a['02'] || '')) return '';
    if ((t['91'] || '').toUpperCase() !== crc(text.slice(0, -4))) return ''; return `${a['01']}:${a['02']}`;
  }
  const H = 36e5;
  // เวลาโอนที่ฝังในเลขรายการ (เวลาไทย)  อ่านได้บางธนาคาร: กสิกรไทย = ลำดับวันของปี + เวลา, บางธนาคารขึ้นต้นด้วยปีเดือนวัน  sent = เวลาที่ส่งสลิป ใช้หาปี
  function at(ref, sent) {
    const [bank, id = ''] = String(ref || '').split(':'), s = +new Date(sent); let m;
    if (bank === '004' && (m = /^\d{3}(\d{3})(\d\d)(\d\d)(\d\d)/.exec(id)) && +m[1] >= 1 && +m[1] <= 366 && +m[2] < 24 && +m[3] < 60 && +m[4] < 60) {
      const y = new Date(s + 7 * H).getUTCFullYear(), all = [y - 1, y, y + 1].map(v => Date.UTC(v, 0, +m[1], +m[2], +m[3], +m[4]) - 7 * H); return { t: all.sort((a, b) => Math.abs(a - s) - Math.abs(b - s))[0], day: false };
    }
    if ((m = /^(20\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/.exec(id))) return { t: Date.UTC(+m[1], m[2] - 1, +m[3]) - 7 * H, day: true }; return null;
  }
  // ผลให้แอดมินดู: [ระดับ, ข้อความ]  ok = ปกติ, warn = ควรดูให้ดี, bad = น่าสงสัยมาก
  function look(o) {
    if (o.ref == null) return [['warn', 'ยังไม่ได้อ่าน QR ในสลิป']]; const r = [];
    if (!o.ref) return [['warn', 'อ่าน QR ในสลิปไม่ได้ (รูปถูกตัด เบลอ หรือไม่ใช่สลิป)']];
    const [b, id] = o.ref.split(':'); if (+o.dup) r.push(['bad', 'เลขรายการนี้อนุมัติไปแล้วในรายการอื่น']); else if (+o.near) r.push(['warn', 'เลขรายการนี้เคยส่งมาแล้ว']);
    r.push(['ok', `โอนจาก${BANK[b] ? 'ธ.' + BANK[b].replace(/^ธ\./, '') : 'ธนาคารรหัส ' + b} เลขรายการ ${id}`]);
    const w = at(o.ref, o.at); if (w) { const gap = +new Date(o.at) - w.t, old = gap > (w.day ? 48 : 24) * H, next = gap < -10 * 6e4; r.push([old || next ? 'bad' : 'ok', `เวลาโอนในเลขรายการ ${new Date(w.t).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'short', ...(w.day ? {} : { timeStyle: 'short' }) })}${old ? ' เป็นสลิปเก่า' : next ? ' อยู่หลังเวลาที่ส่งสลิป' : ''}`]); }
    return r;
  }
  // อ่านจากรูป ลองหลายขนาด เพราะ QR ในสลิปเล็กและรูปแต่ละคนไม่เท่ากัน
  async function scan(src) {
    const im = new Image(); im.src = src; await im.decode();
    for (const side of [1600, 1100, 800, 550, 2200]) {
      const k = side / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); const q = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), r = q && parse(q.data); if (r) return r;
      await new Promise(ok => setTimeout(ok)); // ให้หน้าจอไม่ค้างระหว่างลอง
    }
    return '';
  }
  const SlipQR = { parse, at, look, scan }; if (typeof module === 'object') module.exports = SlipQR; else window.SlipQR = SlipQR;
})();
