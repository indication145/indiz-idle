# เตรียมเสียงคริให้เลือก: ตัดหัวให้กระแทกทันที ตัดเบสที่มือถือไม่ได้ยิน ทำให้สั้น และดังเท่ากันทุกแบบ จะได้เทียบกันได้: python3 sprites/sounds/prep_crit.py
# eleven/hit_crit<แนว>_<1|2>.wav (จาก gen_eleven.py) -> eleven/hit_crit_<1-8>.wav
import os, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); R = 32000; LONG = .32; HEAD = .03  # ยาวไม่เกินกี่วินาที, ยอดเสียงต้องมาภายในกี่วินาที
for n, src in enumerate(['critE_1', 'critE_2', 'critB_1', 'critB_2', 'critC_1', 'critC_2', 'critD_1', 'critD_2'], 1):
    w = wave.open(os.path.join(D, f'hit_{src}.wav')); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768; w.close()
    m = round(len(x) * R / sr); X = np.fft.rfft(x)[:m // 2 + 1]; q = np.arange(len(X)) * sr / len(x); x = np.fft.irfft(X / (1 + (130 / np.maximum(q, 1)) ** 4), m) * R / sr
    top = np.abs(x).argmax(); a = max(0, top - int(R * HEAD)); on = np.flatnonzero(np.abs(x[a:top + 1]) > np.abs(x).max() * .05)[0]; x = x[a + max(0, on - 40):][:int(R * LONG)].copy()
    k = 40; x[:k] *= np.linspace(0, 1, k); f = int(R * .12); x[-f:] *= np.linspace(1, 0, f) ** 2
    e = np.convolve(x ** 2, np.ones(1600) / 1600, 'same').max() ** .5; g = min(.16 / e, .9 / np.abs(x).max()); x *= g
    o = wave.open(os.path.join(D, f'hit_crit_{n}.wav'), 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((x * 32767).round().astype('<i2').tobytes()); o.close(); print(n, src, f'{len(x) / R:.2f} วิ  ดัง {e * g:.3f}')
