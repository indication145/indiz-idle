# สร้างเสียงจาก ElevenLabs (ใช้เครดิตของผู้ใช้): python3 sprites/sounds/gen_eleven.py <ชื่อ> <วินาที> <จำนวนแบบ> "<prompt>"  -> eleven/<ชื่อ>_1.wav ถึง _n.wav (ไม่ทับไฟล์ที่มีอยู่)
# คีย์อยู่ใน Network secrets ของคลาวด์ (api.elevenlabs.io) ห้ามใส่ในไฟล์  เสร็จแล้วจด prompt ใน eleven/README.txt ใส่แถวใน game/admin/sounds.js และรัน make_admin.js
import json, os, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); name, sec, n, text = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
def one(i):
    to = os.path.join(HERE, 'eleven', f'{name}_{i}.wav')
    if os.path.exists(to): return f'{name}_{i} มีอยู่แล้ว ข้าม'
    r = subprocess.run(['curl', '-sS', '-f', '-m', '90', '-X', 'POST', 'https://api.elevenlabs.io/v1/sound-generation?output_format=pcm_48000', '-H', 'content-type: application/json', '-d', json.dumps({'text': text, 'duration_seconds': sec, 'prompt_influence': .3, 'model_id': 'eleven_text_to_sound_v3'})], capture_output=True)
    if r.returncode: return f'{name}_{i} ไม่สำเร็จ {r.stderr.decode()[:200]}'
    w = wave.open(to, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(r.stdout); w.close(); return f'{name}_{i} {len(r.stdout) / 192000:.2f} วิ'
with ThreadPoolExecutor(2) as ex: print('\n'.join(ex.map(one, range(1, n + 1))))
