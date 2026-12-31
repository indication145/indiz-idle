# สร้างดนตรีจาก ElevenLabs Music (ใช้เครดิตของผู้ใช้ คีย์ต้องเปิดสิทธิ์ Music Generation): bash sprites/sounds/gen_music.sh <ชื่อ> <มิลลิวินาที> "<prompt>" -> eleven/music/<ชื่อ>.mp3 (ไม่ทับไฟล์ที่มี)
# เสร็จแล้วจด prompt ใน eleven/README.txt แล้วรัน prep_music.py  ห้าม commit ไฟล์เพลง
d="$(dirname "$0")/eleven/music"; mkdir -p "$d"; o="$d/$1.mp3"; [ -s "$o" ] && { echo "$1 มีอยู่แล้ว ข้าม"; exit; }
b=$(python3 -c 'import json,sys;print(json.dumps({"prompt":sys.argv[1],"music_length_ms":int(sys.argv[2]),"force_instrumental":True}))' "$3" "$2")
c=$(curl -sS -m 280 -o "$o.tmp" -w '%{http_code}' -X POST "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128" -H 'content-type: application/json' -d "$b")
if [ "$c" = 200 ]; then mv "$o.tmp" "$o"; echo "$1 เสร็จ"; else echo "$1 ไม่สำเร็จ $c $(head -c 300 "$o.tmp")"; rm -f "$o.tmp"; fi
