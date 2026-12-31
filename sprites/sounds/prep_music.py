# ทำดนตรีให้วนได้ไม่สะดุด: py sprites/sounds/prep_music.py [ชื่อ ...]  eleven/music/<ชื่อ>.mp3 -> eleven/music_<ชื่อ>.mp3 + .json (ต้องมี ffmpeg)
# หาช่วงที่ต้นกับท้ายเหมือนกันที่สุด (ตรงจังหวะและคอร์ด) แล้วซ้อนรอยต่อ  ไฟล์ที่ได้มีเสียงวนเกินมาหน้าหลังข้างละ PAD วินาที เกมวนช่วง [start, start + dur] จึงไม่โดนช่องเงียบที่ mp3 ใส่หัวท้าย
import glob, json, os, subprocess, sys
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eleven'); SR, H, W, PAD, XF, LOUD = 44100, 441, 4096, .25, .12, .1
def one(n):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/music/{n}.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype(float)
    m = x.mean(1); k = (len(m) - W) // H; F = np.log1p(50 * np.array([np.abs(np.fft.rfft(m[i * H:i * H + W] * np.hanning(W)))[:900] for i in range(k)])); F = np.stack([F[:, a:b].mean(1) for a, b in zip(*(lambda e: (e[:-1], e[1:]))(np.unique(np.geomspace(4, 900, 90).astype(int))))], 1)
    F -= F.mean(0); F /= np.linalg.norm(F, axis=1, keepdims=True) + 1e-9; w = 200  # เทียบ 2 วินาทีรอบรอยต่อ
    best = (-9,)
    for lag in range(int(32 / .01), k - w - 150):  # วนยาวอย่างน้อย 32 วินาที เว้นหัวเพลงครึ่งวินาทีกับท้ายเพลง 1.5 วินาที
        s = (F[:k - lag] * F[lag:]).sum(1); c = np.convolve(s, np.ones(w) / w, 'valid')[50:-150]
        if len(c) and c.max() + lag * 3e-6 > best[0]: i = c.argmax(); best = (c.max() + lag * 3e-6, c.max(), (i + 50 + w // 2) * H, lag * H)
    _, sim, a, L = best; g = m[a:a + 8192]; o = np.array([g @ m[a + L + d:a + L + d + 8192] / np.linalg.norm(m[a + L + d:a + L + d + 8192]) for d in range(-600, 601)]); L += int(o.argmax()) - 600; cor = o.max() / np.linalg.norm(g)
    y = x[a:a + L].copy(); f = int(XF * SR); t = np.linspace(0, 1, f)[:, None]; y[-f:] = y[-f:] * np.cos(t * np.pi / 2) ** (1 if cor < .5 else 2) + x[a - f:a] * np.sin(t * np.pi / 2) ** (1 if cor < .5 else 2)
    v = np.array([np.sqrt((y[i:i + SR].mean(1) ** 2).mean()) for i in range(0, L - SR, SR)]); y *= LOUD / np.sqrt((y.mean(1) ** 2).mean()); y = np.tanh(y / .9) * .9
    p = int(PAD * SR); z = np.concatenate([y[-p:], y, y[:p]]); to = f'{D}/music_{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', to], input=z.astype('<f4').tobytes(), check=True)
    json.dump([PAD / 2, L / SR], open(to[:-3] + 'json', 'w')); X = np.abs(np.fft.rfft(m)) ** 2; q = np.fft.rfftfreq(len(m), 1 / SR)
    print(f'{n:8s} วน {L / SR:.2f} วิ จาก {a / SR:.1f}  เหมือน {sim:.2f} คลื่น {cor:.2f}  เบาสุด {20 * np.log10(v.min() / np.median(v)):.0f} dB  <150 Hz {100 * X[q < 150].sum() / X.sum():.0f}%  {os.path.getsize(to) >> 10} KB', flush=True)
for n in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(D + '/music/*.mp3')): one(n)
