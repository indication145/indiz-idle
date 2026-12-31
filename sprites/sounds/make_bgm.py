# เพลงพื้นหลังที่ผู้ใช้เลือก -> game/bgm_<ที่ใช้>.js: py sprites/sounds/make_bgm.py [ที่ใช้ ...]  (ไฟล์เดียวกับที่ฟังในแท็บเสียงของหน้าแอดมิน)
# เปลี่ยนเพลง: แก้ SONG แล้วรันใหม่ แก้ now ใน game/admin/sounds.js ให้ตรง  ไม่มี .mp3 ให้แกะด้วย node sprites/sounds/make_admin.js wav music
import base64, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SONG = {'login': 'login_10', 'tower': 'login_8', 'special': 'login_9', 'menu': 'menu_1', 'boss': 'boss_5', 'day': 'field_2', 'coast': 'coast_1', 'desert': 'desert_1', 'night': 'night_1', 'snow': 'snow_1', 'forge': 'forge_1', 'olympus': 'olympus_1'}  # ผู้ใช้เลือก 2026-12-31  login สลับเป็น login_6 (ร้อง) หรือ login_11 (ดนตรีล้วนของ 6) ได้
for k, n in SONG.items():
    if sys.argv[1:] and k not in sys.argv[1:]: continue
    f = os.path.join(HERE, 'eleven', f'music_{n}'); b = open(f + '.mp3', 'rb').read(); to = os.path.join(HERE, '..', '..', 'game', f'bgm_{k}.js')
    open(to, 'w', encoding='utf-8', newline='\n').write("// สร้างจาก sprites/sounds/make_bgm.py ห้ามแก้เอง  เพลงจาก ElevenLabs Music ใช้เฉพาะในเกมนี้  [[เริ่มวน, ยาว] วินาที, mp3]\n(window.BGM = window.BGM || {})." + k + ' = [' + json.dumps(json.load(open(f + '.json'))) + ", '" + base64.b64encode(b).decode() + "'];\n"); print(k, n, os.path.getsize(to) >> 10, 'KB')
