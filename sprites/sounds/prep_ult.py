# เสียงอัลติรายตัวจาก ElevenLabs -> แบบให้เลือกในหน้าแอดมิน: py sprites/sounds/prep_ult.py
# อ่าน eleven/hero_<id>_<up|hit><A|B>_<1|2>.wav รวมเป็น eleven/ult_<id>_<1-4>.wav (A1 A2 B1 B2)  ไฟล์เดียว: LEAD วินาทีแรก = รวมพลัง ต่อด้วยระเบิด  เกมกับหน้าแอดมินตัดที่ LEAD ให้ระเบิดตรงกับดาเมจ และเล่นซ้ำตามจำนวนครั้งที่โดน
# ลดเสียงต่ำที่ลำโพงมือถือไม่ออก
import glob, os, re, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); SR, OUT, LEAD = 48000, 32000, .6
SOFT = {'selene'}  # ท่ารักษา: ไม่ตัดช่วงค่อยๆ ดังขึ้นออก
rms = lambda x: max(np.sqrt((x[i:i + 2400] ** 2).mean()) for i in range(0, len(x), 2400))
def load(f):
    w = wave.open(os.path.join(D, f)); assert w.getframerate() == SR; x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
    q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * (1 - .72 / (1 + (q / 220) ** 4)) * (q > 45) * (q < OUT * .47), len(x))
for id in sorted({re.match(r'hero_(\w+)_(?:up|hit)[AB]_', os.path.basename(f))[1] for f in glob.glob(os.path.join(D, 'hero_*.wav'))}):
    for i, k in enumerate(('A_1', 'A_2', 'B_1', 'B_2'), 1):
        u, h = load(f'hero_{id}_up{k}.wav'), load(f'hero_{id}_hit{k}.wav'); L = int(SR * LEAD)
        e = np.convolve(np.abs(u), np.ones(1440) / 1440, 'same'); u = u[:np.flatnonzero(e > e.max() * .3)[-1] + 1][-L:]; u = u * np.linspace(.15, 1, len(u)); u[-240:] *= np.linspace(1, 0, 240); u = np.r_[np.zeros(L - len(u)), u]
        e = np.convolve(np.abs(h), np.ones(960) / 960, 'same'); pk = e.argmax(); on = np.flatnonzero(e > e.max() * .15)[0]
        h = h[max(0, on - 96 if id in SOFT or pk < SR * .1 else pk - int(SR * .04)):]; f = min(len(h) // 2, int(SR * .4)); h[-f:] *= np.linspace(1, 0, f) ** 1.5; h[:144] *= np.linspace(0, 1, 144)
        x = np.r_[u * .6 / rms(u), h / rms(h)]; x = np.interp(np.arange(0, len(x) - 1, SR / OUT), np.arange(len(x)), x); x *= .85 / np.abs(x).max()
        o = wave.open(os.path.join(D, f'ult_{id}_{i}.wav'), 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(OUT); o.writeframes((x * 32767).astype('<i2').tobytes()); o.close()
        c = lambda x: (lambda X, q: int((X * q).sum() / X.sum()))(np.abs(np.fft.rfft(x)) ** 2, np.fft.rfftfreq(len(x), 1 / SR)); print(f'{id:10s}{i} ยาว {len(x) / OUT:.2f} รวมพลังดังตั้งแต่ {np.flatnonzero(np.abs(u) > np.abs(u).max() * .1)[0] / SR:.2f} ความสูง {c(u)} / {c(h)} ยอดของระเบิดที่ {np.abs(h).argmax() / SR:.2f}')
