# เสียงอัญเชิญ ผลการต่อสู้ เสียงตี และเสียงอัลติที่ผู้ใช้เลือกในแท็บเสียงของหน้าแอดมิน -> game/<ส่วน>_sfx.js: py sprites/sounds/make_clips.py [ส่วน]
# เปลี่ยนแบบ: ให้ผู้ใช้เลือกในหน้าแอดมินก่อน แล้วแก้เลขที่ PICK และ now ใน game/admin/sounds.js  ไม่มี .wav ให้แกะด้วย node sprites/sounds/make_admin.js wav <ส่วน>
import base64, json, os, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
PICK = {
    'gacha': {'charge': 3, 'card': 3, 'sr': 3, 'ssr': 3},  # ผู้ใช้เลือก 2026-12-30
    'battle': {'boss': 9, 'win': 1, 'lose': 3},  # ผู้ใช้เลือก 2026-12-30
    'hit': {'blade': 1, 'heavy': 4, 'pierce': 2, 'magic': 8, 'thetis': 2, 'elf_water': 1, 'chloris': 2, 'dionysus': 1, 'chandra': 1, 'selene': 3, 'asteria': 2, 'elf_moon': 3},  # ผู้ใช้เลือก 2026-12-30 กลุ่มอาวุธ แล้วต่อด้วยเสียงเฉพาะตัว (id ฮีโร่)
    'ult': {'suriyan': 2, 'circe': 1, 'tharawadi': 4, 'achilles': 4, 'orion': 3, 'artemis': 4, 'lycaon': 2, 'selene': 1, 'hades': 1, 'chandra': 1, 'phana': 3, 'pan': 1, 'thetis': 1, 'nyx': 3, 'eos': 1, 'proteus': 1, 'prometheus': 1, 'medea': 3, 'dionysus': 2, 'atlas': 3},  # ผู้ใช้เลือก 2026-12-30 และ SR 2026-12-31 (id ฮีโร่)
    'music': {'menu': 'menu_1', 'day': 'field_2', 'coast': 'coast_1', 'night': 'night_1', 'desert': 'desert_1', 'snow': 'snow_1', 'forge': 'forge_1', 'olympus': 'olympus_1'},  # ผู้ใช้เลือก 2026-12-31 (id บท)  บอสยังไม่ได้เลือก
}
RATE = {'ult': 24000}  # อัลติมีหลายไฟล์และยาว ลดให้โหลดเบา
LOUD = {'battle_boss': .55}  # เบากว่าปกติ ต้องตรงกับเลขความดังใน opts ของ game/admin/sounds.js
for part, picks in PICK.items():
    if sys.argv[1:] and part not in sys.argv[1:]: continue
    if part == 'music':  # แยกไฟล์ละเพลง เกมโหลดเฉพาะเพลงที่ใช้  ต้นฉบับ mp3 กับ .json (ช่วงวน) จาก prep_music.py หรือ node make_admin.js wav music
        for k, n in picks.items():
            p = os.path.join(HERE, 'eleven', f'music_{n}'); d = [base64.b64encode(open(p + '.mp3', 'rb').read()).decode(), json.load(open(p + '.json'))]
            open(os.path.join(HERE, '..', '..', 'game', f'mu_{k}.js'), 'w', encoding='utf-8', newline='\n').write("// สร้างจาก sprites/sounds/make_clips.py ห้ามแก้เอง  เพลงจาก ElevenLabs ใช้เฉพาะในเกมนี้  [mp3, [เริ่ม, ยาว] วินาที]\n(w => { (w.MUSFX ||= {})." + k + ' = ' + json.dumps(d, separators=(',', ':')) + "; })(typeof window === 'undefined' ? module.exports : window);\n"); print(k, len(d[0]) // 1024, 'KB', d[1])
        continue
    out = {}
    for k, n in picks.items():
        w = wave.open(os.path.join(HERE, 'eleven', f'{part}_{k}_{n}.wav')); sr = w.getframerate(); assert w.getsampwidth() == 2
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
        # ดังเท่ากับที่ฟังในหน้าแอดมิน: ช่วง .05 วิที่ดังสุด = .1 แต่ยอดไม่เกิน .9
        m = max(np.sqrt((x[i:i + sr // 20] ** 2).mean()) for i in range(0, len(x), sr // 20)); x = x * min(.1 / m, .9 / np.abs(x).max()) * LOUD.get(f'{part}_{k}', 1)
        r = min(RATE.get(part, 32000), sr); X = np.fft.rfft(x); X[np.fft.rfftfreq(len(x), 1 / sr) > r * .47] = 0; x = np.fft.irfft(X, len(x)); x = np.interp(np.arange(0, len(x) - 1, sr / r), np.arange(len(x)), x)
        on = np.flatnonzero(np.abs(x) > .002); x = x[0 if part == 'ult' else max(0, on[0] - 40):on[-1] + 1]  # อัลติห้ามตัดหัว: ระเบิดต้องเริ่มที่วินาที LEAD
        f = min(len(x) // 4, int(r * .06)); x[-f:] *= np.linspace(1, 0, f); x[:24] *= np.linspace(0, 1, 24)
        p = np.abs(x).max(); assert p < 1, (k, p); out[k] = [r, base64.b64encode((x * 32767).astype('<i2').tobytes()).decode()]; print(f'{k:7s} {len(x) / r:.2f}s peak {p:.2f}')
    g = os.path.join(HERE, '..', '..', 'game', f'{part}_sfx.js')
    open(g, 'w', encoding='utf-8', newline='\n').write("// สร้างจาก sprites/sounds/make_clips.py ห้ามแก้เอง  เสียงจาก ElevenLabs ใช้เฉพาะในเกมนี้  [ตัวอย่างต่อวินาที, เสียง 16 บิต]\n(typeof window === 'undefined' ? module.exports : window)." + part.upper() + "SFX = " + json.dumps(out, separators=(',', ':')) + ';\n'); print(os.path.getsize(g) // 1024, 'KB')
