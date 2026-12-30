# เสียงอัลติจาก ElevenLabs -> แบบให้เลือกในหน้าแอดมิน: py sprites/sounds/prep_ult.py  อ่าน eleven/ult_<ธาตุ>_<up|hit><A|B>_<1|2>.wav เขียน eleven/ult_<ธาตุ>_<up|hit>_<1-4>.wav (A1 A2 B1 B2)
# up = รวมพลัง ต้องดังขึ้นเรื่อยๆ แล้วจบที่จังหวะกระแทก (ไฟล์ที่ดังตอนต้นเล่นกลับหลัง)  hit = ระเบิด ต้องเริ่มที่จังหวะกระแทกทันที  ลดเสียงต่ำที่ลำโพงมือถือไม่ออก
import os, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); SR, OUT = 48000, 32000
for el in ('fire', 'water', 'leaf', 'moon'):
    for part in ('up', 'hit'):
        for i, src in enumerate(('A_1', 'A_2', 'B_1', 'B_2'), 1):
            w = wave.open(os.path.join(D, f'ult_{el}_{part}{src}.wav')); assert w.getframerate() == SR
            x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
            q = np.fft.rfftfreq(len(x), 1 / SR); low = 1 / (1 + (q / 220) ** 4); X = np.fft.rfft(x) * (1 - .72 * low) * (q > 45) * (q < OUT * .47); x = np.fft.irfft(X, len(x))
            env = np.convolve(np.abs(x), np.ones(960) / 960, 'same'); pk = env.argmax(); note = ''
            if part == 'up':
                if pk < len(x) * .55: x = x[::-1]; env = env[::-1]; pk = env.argmax(); note = 'กลับหลัง'
                x = x[:min(len(x), pk + 1400)]; x = x[-int(SR * .62):]; n = len(x); x = x * np.linspace(.12, 1, n) ** 1.2; x[-480:] *= np.linspace(1, 0, 480)
            else:
                on = max(0, pk - int(SR * .04)) if pk > SR * .1 else max(0, np.flatnonzero(np.abs(x) > np.abs(x).max() * .1)[0] - 96)
                x = x[on:]; f = min(len(x) // 2, int(SR * .4)); x[-f:] *= np.linspace(1, 0, f) ** 1.5; x[:144] *= np.linspace(0, 1, 144)
            x = np.interp(np.arange(0, len(x) - 1, SR / OUT), np.arange(len(x)), x); x *= .85 / np.abs(x).max()
            o = wave.open(os.path.join(D, f'ult_{el}_{part}_{i}.wav'), 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(OUT); o.writeframes((x * 32767).astype('<i2').tobytes()); o.close()
            print(f'ult_{el}_{part}_{i} {len(x) / OUT:.2f} วิ {note}')
