# เสียงพูดฮีโร่ตอนใช้อัลติ: py sprites/sounds/prep_voice.py <id> <ไฟล์ .pcm 16 บิต 48000 ช่องเดียว> <ตะโกนเริ่ม> <ตะโกนจบ> <พูดเริ่ม> <พูดจบ> (วินาที)
# ได้ eleven/voice_<id>_<1-3>.wav: 1 = ประโยคอย่างเดียว, 2 = ตะโกนต่อด้วยประโยคทันที, 3 = เต็มตามต้นฉบับ  เสร็จแล้วรัน node sprites/sounds/make_admin.js voice (ต้องมี ult_*.wav ที่ฟังคู่กัน แกะด้วย make_admin.js wav ult)
import os, sys, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); R = 48000
hero, src, a, b, c, d = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7]); x = np.fromfile(src, '<i2').astype(float) / 32768
def cut(s, e): # ขอบนุ่ม กันเสียงแตก
    y = x[int(s * R):int(e * R)].copy(); n = int(.012 * R); y[:n] *= np.linspace(0, 1, n); n = int(.05 * R); y[-n:] *= np.linspace(1, 0, n); return y
for i, y in enumerate([cut(c, d), np.concatenate([cut(a, b), cut(c, d)]), cut(a, d)], 1):
    w = wave.open(os.path.join(D, f'voice_{hero}_{i}.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close(); print(f'voice_{hero}_{i} {len(y) / R:.2f} วิ')
