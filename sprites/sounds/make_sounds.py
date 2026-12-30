# ตัดเสียงต้นฉบับใน raw/ เป็น game/sfx.js (ฝังเป็นข้อความ เปิดเกมจากไฟล์ตรงๆ ก็มีเสียง): py sprites/sounds/make_sounds.py
import base64, json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
# ชื่อในเกม: (ไฟล์, ความถี่ตัวอย่าง, เริ่มวินาที, ยาวสุด, เลื่อนคีย์กี่ครึ่งเสียงให้เข้ากับบันไดเสียง F ของ MUSIC ใน sound.js)
PICK = {
    'swing1': ('swing', 22050, 0, 1, 0), 'swing2': ('swing2', 22050, 0, 1, 0), 'swing3': ('swing3', 22050, 0, 1, 0),
    'steel1': ('sword-unsheathe2', 32000, 0, 1, 0), 'steel2': ('sword-unsheathe4', 32000, 0, 1, 0), 'ring': ('metal-ringing', 32000, 0, 1, 0),
    'splash1': ('splash_05', 22050, 0, 1.1, 0), 'splash2': ('splash_07', 22050, 0, 1.1, 0), 'splash3': ('splash_04', 22050, 0, 1, 0),
    'cast': ('magical_3', 22050, 0, 1.4, -2), 'glow': ('magical_1', 22050, 0, 1.4, -.5), 'zap': ('magic1', 22050, 0, 1, 0),
    'cure1': ('Cure1', 22050, 0, 1.5, -2), 'cure2': ('Cure7', 22050, 0, 1.5, 0), 'cure3': ('Cure4', 22050, 0, 1.2, 0),
    'growl': ('wolfman', 22050, 0, 1, 0), 'rush': ('teleport', 22050, 2.7, 1.5, 0),
    # โจมตีปกติ (TAP ใน sound.js): สั้นมาก ตัดหัวให้ดังทันทีที่โดน
    'flesh1': ('slime3', 22050, .06, .16, 0), 'flesh2': ('slime4', 22050, .04, .16, 0), 'bite': ('bite-small', 22050, .02, .09, 0), 'knock': ('wood-small', 22050, .01, .15, 0),
    'mail': ('chainmail1', 22050, .02, .26, 0), 'pound': ('cloth-heavy', 22050, .035, .1, 0), 'glass': ('bottle', 22050, .02, .24, 0), 'clink': ('metal-small2', 22050, 0, .12, 0),
    'pop': ('bubble', 22050, .03, .14, 0), 'coin': ('coin3', 32000, 0, .22, 0),
}
def read(p):
    w = wave.open(p); n, c, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate(); b = np.frombuffer(w.readframes(n), np.uint8)
    if sw == 3: b = b.reshape(-1, 3).astype(np.int32); x = ((b[:, 0] << 8 | b[:, 1] << 16 | b[:, 2] << 24) >> 8) / 2 ** 23
    else: x = b.view(np.int16) / 32768
    return x.reshape(-1, c).mean(1), sr
out = {}
for k, (f, rate, t0, most, key) in PICK.items():
    x, sr = read(os.path.join(HERE, 'raw', f + '.wav')); x = x[int(t0 * sr):int((t0 + most) * sr)]; step = sr / rate * 2 ** (key / 12)
    X = np.fft.rfft(x); X[np.fft.rfftfreq(len(x), 1 / sr) > sr / step * .47] = 0; x = np.fft.irfft(X, len(x))  # ตัดความถี่สูงเกินก่อนย่อ
    x = np.interp(np.arange(0, len(x) - 1, step), np.arange(len(x)), x); x -= x.mean(); x /= np.abs(x).max()
    on = np.flatnonzero(np.abs(x) > .006); x = x[max(0, on[0] - 40):on[-1] + 1]; m = min(len(x) // 3, int(rate * .3 if len(x) > rate else rate * .04)); x[-m:] *= np.linspace(1, 0, m); a = min(60, len(x)); x[:a] *= np.linspace(0, 1, a)
    # ระดับเสียงเท่ากันโดยวัดช่วง 50 ms ที่ดังสุด แต่ไม่ให้แตก  p = วินาทีที่ดังสุด ใช้จัดให้ตรงจังหวะ
    n = int(rate * .05); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); x *= min(.35 / e.max(), .95 / np.abs(x).max()); p = float(e.argmax()) / rate
    out[k] = [rate, round(p, 3), base64.b64encode((x * 32767).astype('<i2').tobytes()).decode()]; print(f'{k:8s} {len(x) / rate:.2f}s ดังสุดที่ {p:.3f}')
g = os.path.join(HERE, '..', '..', 'game', 'sfx.js')
open(g, 'w', encoding='utf-8', newline='\n').write("// สร้างจาก sprites/sounds/make_sounds.py ห้ามแก้เอง  [ตัวอย่างต่อวินาที, วินาทีที่ดังสุด, เสียง 16 บิต]\n(typeof window === 'undefined' ? module.exports : window).SFX = " + json.dumps(out, separators=(',', ':')) + ';\n'); print(os.path.getsize(g) // 1024, 'KB')
