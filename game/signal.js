// สัญญาณสด (Supabase Realtime): เครื่องใหม่เข้าบัญชีแล้วบอกเครื่องเดิมทันที เครื่องเดิมจะได้เด้งออกใน 1-2 วินาที (ผู้ใช้เลือกแบบนี้ 2027-01-02)
// สัญญาณเป็นแค่ "ลองถามเซิร์ฟเวอร์ดู" ใครส่งปลอมก็ทำให้หลุดไม่ได้ เพราะ indiz_save เป็นคนตัดสิน  ต่อไม่ได้หรือเกินโควตา (แผนฟรี 200 สาย) = เกมเล่นได้ปกติ รู้ตัวตอนส่งเซฟทุก 60 วินาทีแบบเดิม
(function () {
'use strict';
const BEAT = 25e3, FIRST = 5e3, MOST = 3e5, id = Math.random().toString(36).slice(2);
let ws = null, url = '', key = '', room = '', hit = null, ref = 0, fails = 0, beat = 0, again = 0, owed = false;
const send = (topic, event, payload) => { const r = String(++ref); ws.send(JSON.stringify({ topic, event, payload, ref: r, ...(event === 'phx_join' && { join_ref: r }) })); };
function drop() { clearInterval(beat); clearTimeout(again); beat = again = 0; const w = ws; ws = null; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { /* ปิดไปแล้ว */ } } }
// รอนานขึ้นเรื่อยๆ และสุ่มเวลา ทุกเครื่องจะได้ไม่ต่อใหม่พร้อมกันตอนเซิร์ฟเวอร์ล่ม
function retry() { drop(); if (!room) return; again = setTimeout(open, Math.min(MOST, FIRST * 2 ** fails++) * (.5 + Math.random() / 2)); }
function open() {
  drop(); if (!room) return; const topic = 'realtime:' + room; try { ws = new WebSocket(`${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`); } catch (e) { return retry(); }
  ws.onclose = ws.onerror = retry; owed = true;
  ws.onopen = () => send(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } });
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (x) { return; } const p = m.payload || {}; owed = false;
    if (m.topic !== topic) return; if (m.event === 'phx_error' || m.event === 'phx_close' || m.event === 'phx_reply' && p.status !== 'ok') return retry();
    if (m.event === 'phx_reply') fails = 0; else if (m.event === 'broadcast' && p.event === 'in' && (p.payload || {}).from !== id && hit) hit();
  };
  beat = setInterval(() => { if (owed) return retry(); owed = true; send('phoenix', 'heartbeat', {}); }, BEAT); // ไม่มีคำตอบทั้งรอบ = สายตาย ต่อใหม่
}
window.Signal = {
  // ฟังห้องนี้ห้องเดียว ('' = เลิกฟัง)
  listen(u, k, r, f) { url = u; key = k; hit = f; if (r === room) return; room = r; fails = 0; open(); },
  poke() { if (room && !ws) { fails = 0; open(); } }, // กลับมาที่หน้าเกม: สายขาดอยู่ให้ต่อเลย
  ping(u, k, r) { return fetch(u + '/realtime/v1/api/broadcast', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: k }, body: JSON.stringify({ messages: [{ topic: r, event: 'in', payload: { from: id }, private: false }] }) }).catch(() => {}); },
};
})();
