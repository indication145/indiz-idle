# เสียงพูดฮีโร่จาก ElevenLabs Text to Speech: py sprites/sounds/prep_voice2.py <id> <โฟลเดอร์> [เลขแบบแรก] <นักพากย์ ...>
# อ่าน <นักพากย์>_say.pcm (ประโยคอย่างเดียว) และ <นักพากย์>_cry.pcm (ตะโกนแล้วพูด) 16 บิต 48000 ช่องเดียว -> eleven/voice_<id>_<n>.wav เรียง say cry ทีละนักพากย์ (ไม่มีไฟล์ cry = ข้าม)
# ช่องเงียบเหลือ GAP วินาที เสียงตะโกนเหลือไม่เกิน CRY วินาที ให้จบทันคัตซีน (ท่อนแรกเป็นคำพูดหรือเสียงหัวเราะ ตั้ง CRY=1 กันคำขาด) เก็บที่ 24000 เท่าในเกม หน้าแอดมินจะได้โหลดเบา  เสร็จแล้วรัน make_admin.js voice
import os, sys, wave
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); R = 48000; W = R // 100; GAP, CRY = .1, float(os.environ.get('CRY', .6))
def prep(f, cry):
    b = open(f, 'rb').read(); x = np.frombuffer(b[:len(b) // 2 * 2], '<i2') / 32768; n = len(x) // W; e = np.sqrt((x[:n * W].reshape(n, W) ** 2).mean(1)); on = np.r_[0, e > e.max() * .04, 0]
    seg = list(zip(np.flatnonzero(np.diff(on) > 0), np.flatnonzero(np.diff(on) < 0))); out = []
    for s, t in seg:  # ช่องเงียบสั้นกว่า .12 วิ (ตัวสะกด) ถือเป็นคำเดียวกัน
        if out and s - out[-1][1] < 12: out[-1][1] = t
        else: out.append([s, t])
    out = [o for o in out if o[1] - o[0] > 5]; parts = []
    for i, (s, t) in enumerate(out):
        y = x[max(0, s - 2) * W:(t + 4) * W].copy()
        if cry and i == 0 and len(out) > 2: y = y[:int(CRY * R)]
        k = min(len(y) // 3, int(.1 * R)) if cry and i == 0 else int(.03 * R); y[-k:] *= np.linspace(1, 0, k); y[:240] *= np.linspace(0, 1, 240); parts += [y, np.zeros(int(GAP * R))]
    return np.concatenate(parts[:-1]), [round((t - s) / 100, 2) for s, t in out]
if __name__ == '__main__':
    hero, src, names = sys.argv[1], sys.argv[2], sys.argv[3:]; first = int(names.pop(0)) if names[0].isdigit() else 1
    for i, (v, t) in enumerate([(v, t) for v in names for t in ('say', 'cry') if t == 'say' or os.path.exists(os.path.join(src, f'{v}_cry.pcm'))], first):
        y, seg = prep(os.path.join(src, f'{v}_{t}.pcm'), t == 'cry'); X = np.fft.rfft(y); X[np.fft.rfftfreq(len(y), 1 / R) > 11300] = 0; y = np.fft.irfft(X, len(y))[::2]; y = y * .85 / np.abs(y).max()
        w = wave.open(os.path.join(D, f'voice_{hero}_{i}.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R // 2); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close(); print(f'voice_{hero}_{i} {v} {t} {len(y) * 2 / R:.2f} วิ ช่วงเสียง {seg}')
