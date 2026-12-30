# เสียงปุ่มและเมนูที่ผู้ใช้ approve แล้ว -> game/ui_sfx.js (ฝังเป็นข้อความ เปิดเกมจากไฟล์ตรงๆ ก็มีเสียง): py sprites/sounds/make_ui.py [ชื่อเสียงที่แก้] ใส่ชื่อ = เสียงอื่นคงเดิม
# เปลี่ยนแบบ: ให้ผู้ใช้ฟังที่ tests/sound.html ก่อน แล้วแก้เลขที่ PICK  ต้นฉบับ .wav อยู่ในเครื่องผู้ใช้เท่านั้น (ห้าม commit ดู eleven/README.txt)
import base64, json, os, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
PICK = {'tap': 8, 'open': 3, 'reward': 4, 'win': 2, 'fail': 3}  # ผู้ใช้เลือก 2026-12-30  อัปเลเวลใช้เสียงเดียวกับรับรางวัล (UISAME ใน game/sound.js)
RATE = {'tap': 48000, 'reward': 32000, 'win': 32000}  # เสียงที่มีความถี่สูงมากต้องเก็บละเอียด ไม่ใส่ = 24000
LOUD = 1.7  # เก็บในไฟล์ดังกว่าหน้าลองฟังเท่านี้ (ไม่ให้แตก) แล้วลดกลับตอนเล่นที่ UIVOL ใน game/sound.js
G = os.path.join(HERE, '..', '..', 'game', 'ui_sfx.js'); out = {}; old = json.loads(open(G, encoding='utf-8').read().split('UISFX = ')[1].rstrip(';\n')) if sys.argv[1:] else {}
for k, n in PICK.items():
    if old and k not in sys.argv[1:]: out[k] = old[k]; continue
    w = wave.open(os.path.join(HERE, 'eleven', f'ui_{k}_{n}.wav')); sr = w.getframerate(); assert w.getsampwidth() == 2
    x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
    # ความดังเท่ากับที่ฟังใน tests/sound.html: เฉลี่ยช่วง .05 วิที่ดังสุด = .1 แต่ยอดไม่เกิน .9
    m = max(np.sqrt((x[i:i + sr // 20] ** 2).mean()) for i in range(0, len(x), sr // 20)); x = x * min(.1 / m, .9 / np.abs(x).max()) * LOUD
    rate = RATE.get(k, 24000); X = np.fft.rfft(x); X[np.fft.rfftfreq(len(x), 1 / sr) > rate * .47] = 0; x = np.fft.irfft(X, len(x)); x = np.interp(np.arange(0, len(x) - 1, sr / rate), np.arange(len(x)), x)
    on = np.flatnonzero(np.abs(x) > .01); x = x[max(0, on[0] - 40):on[-1] + 1]; f = min(len(x) // 4, int(rate * .06)); x[-f:] *= np.linspace(1, 0, f); x[:24] *= np.linspace(0, 1, 24)
    p = np.abs(x).max(); assert p < 1, (k, p); out[k] = [rate, base64.b64encode((x * 32767).astype('<i2').tobytes()).decode()]; print(f'{k:7s} {len(x) / rate:.2f}s peak {p:.2f}')
open(G, 'w', encoding='utf-8', newline='\n').write("// สร้างจาก sprites/sounds/make_ui.py ห้ามแก้เอง  เสียงจาก ElevenLabs ใช้เฉพาะในเกมนี้  [ตัวอย่างต่อวินาที, เสียง 16 บิต]\n(typeof window === 'undefined' ? module.exports : window).UISFX = " + json.dumps(out, separators=(',', ':')) + ';\n'); print(os.path.getsize(G) // 1024, 'KB')
