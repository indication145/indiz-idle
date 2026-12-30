# เตรียมเสียงโจมตีปกติรายฮีโร่ให้เลือก: ตัดหัวให้โดนทันที ตัดเบสที่มือถือไม่ได้ยิน ลดเสียงซ่าแหลม สั้น และดังเท่าเสียงเวทที่อยู่ในเกม (hit_magic_8): python3 sprites/sounds/prep_hero.py
# eleven/hit_<ฮีโร่>_<แนว>_<1|2>.wav (จาก gen_eleven.py) -> eleven/hit_<ฮีโร่>_<1-4>.wav
import os, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); R = 32000; LONG = .34; HEAD = .03  # ยาวไม่เกินกี่วินาที, ยอดเสียงต้องมาภายในกี่วินาที
USE = {'thetis': 'a1 a2 b1 b2', 'elf_water': 'a1 a2 b1 b2', 'chloris': 'a1 a2 b1 b2', 'dionysus': 'a1 a2 b1 b2',
       'chandra': 'c1 c2 d1 d2', 'selene': 'c1 c2 b1 b2', 'asteria': 'a1 a2 b2 c1', 'elf_moon': 'a1 a2 b1 b2'}
def load(n):
    w = wave.open(os.path.join(D, n + '.wav')); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768; w.close()
    m = round(len(x) * R / sr); X = np.fft.rfft(x); X = np.pad(X, (0, max(0, m // 2 + 1 - len(X))))[:m // 2 + 1]; q = np.arange(len(X)) * sr / len(x)
    return np.fft.irfft(X / (1 + (200 / np.maximum(q, 1)) ** 4) / (1 + (q / 5000) ** 4), m) * R / sr
def loud(x):  # ความดังแบบที่หูได้ยินคร่าวๆ: ช่วง 50 มิลลิวินาทีที่ดังสุด เสียงสูงกว่า 2,000 Hz นับมากขึ้น
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / R); y = np.fft.irfft(X * (1 + np.clip(q / 2000, 0, 1) * .4), len(x)); return np.convolve(y ** 2, np.ones(1600) / 1600, 'same').max() ** .5
GOAL = loud(load('hit_magic_8')); print(f'เป้า {GOAL:.3f}')
for who, use in USE.items():
    for n, s in enumerate(use.split(), 1):
        x = load(f'hit_{who}_{s[0]}_{s[1]}')
        top = np.abs(x).argmax(); a = max(0, top - int(R * HEAD)); on = np.flatnonzero(np.abs(x[a:top + 1]) > np.abs(x).max() * .05)[0]; x = x[a + max(0, on - 40):][:int(R * LONG)].copy()
        k = 40; x[:k] *= np.linspace(0, 1, k); f = int(R * .14); x[-f:] *= np.linspace(1, 0, f) ** 2
        g = GOAL / loud(x)
        for _ in range(8): g *= GOAL / loud(np.tanh(x * g / .9) * .9)  # ยอดแหลมเกินกดลงนุ่มๆ ให้ดังเท่ากันได้
        x = np.tanh(x * g / .9) * .9
        o = wave.open(os.path.join(D, f'hit_{who}_{n}.wav'), 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((x * 32767).round().astype('<i2').tobytes()); o.close(); print(who, n, s, f'{len(x) / R:.2f} วิ  ดัง {loud(x):.3f}  ขยาย {g:.1f}')
