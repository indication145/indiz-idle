เสียงจาก ElevenLabs Sound Effects v3 (Prompt Influence 30% เปิด Auto-enhance) สร้าง 2026-12-30 ในแผน Starter (มี Commercial License)
ไฟล์เสียงไม่ขึ้น GitHub (.gitignore) เพราะข้อตกลงห้ามแจกเป็นไฟล์เดี่ยว  free/ = ชุดจากแผนฟรี ห้ามใส่ในเกม
อยู่ในเกมแล้วเฉพาะแบบที่ PICK ใน make_ui.py เลือก (ผู้ใช้ approve 2026-12-30)  ท้ายชื่อ _1 ถึง _4 = แบบที่
ui_tap 0.5 วิ: Mobile fantasy RPG button tap, one very short soft wooden click with a tiny warm crystal ping, dry, clear, no reverb, no voice
ui_open 0.5 วิ: Mobile fantasy RPG menu window open, short soft parchment swish with a light warm crystal chime, dry, clear, gentle, no voice
ui_level 1 วิ: Mobile fantasy RPG level up sound, quick rising magic shimmer into one bright warm crystal bell hit, clean and gentle, no voice
ui_reward 1.5 วิ: Mobile fantasy RPG reward claimed jingle, warm crystal bells, three rising notes, soft gold sparkle tail, clean and gentle, no voice
ui_win 1 วิ: Mobile fantasy RPG success sound, two quick bright warm crystal bell notes going up, small sparkle, clean and gentle, no voice
ui_fail 1 วิ: Mobile fantasy RPG failure sound, two soft low muted crystal bell notes going down, short, gentle, not harsh, no voice
gacha_charge 3.5 วิ: Mobile fantasy RPG summoning charge up, magic energy gathering into a crystal, soft shimmering rise that keeps building, warm crystal tones, ends at the peak without impact, no voice
gacha_card 0.8 วิ: Mobile fantasy RPG magic card reveal, quick soft card flip whoosh into one small warm crystal chime, dry, clear, gentle, no voice
gacha_sr 2 วิ: Mobile fantasy RPG rare hero summon reveal, crystal bursts open with a soft magic impact, then bright warm crystal bells, purple sparkle tail, clean, no voice
gacha_ssr 3.5 วิ: Mobile fantasy RPG legendary hero summon reveal, big crystal shatter with deep warm magic boom, then triumphant rising golden crystal bells and a short majestic orchestral swell, long sparkle tail, epic but clean, no voice
ui_tap_5-8 0.5 วิ (ผู้ใช้ขอทุ้ม นุ่ม สั้น อย่าต่ำกว่าราว 250 Hz ลำโพงมือถือไม่ออกเสียง): Mobile game button tap, single very short soft hollow wooden marimba tap with a felt mallet, warm mellow mid-low tone around 500 Hz, rounded, gentle, dry, no sharp click, no reverb, no voice
battle_* สร้างผ่าน API ด้วย ../gen_eleven.py (รุ่น eleven_text_to_sound_v3 influence .3) แกะไฟล์กลับได้จาก game/admin/snd_battle.bin
battle_boss_1 2 4 2 วิ: Mobile fantasy RPG boss appears, ominous mid-range brass horn call around 400 Hz, two dramatic notes, with a dark ringing crystal bell and a short magic swell, clear on small phone speakers, no sub bass, no drum boom, no voice
battle_boss_3 2 วิ: Mobile fantasy RPG boss appears warning, deep warm war horn note around 200 Hz with a soft heavy drum hit and a low dark crystal bell shimmer, ominous but clean, short tail, no voice
battle_win_1 2 3 2.5 วิ: Mobile fantasy RPG battle victory fanfare, short triumphant rising warm crystal bells with soft brass and a light golden sparkle tail, bright, clean, uplifting, no voice
battle_win_4 2.5 วิ: Mobile fantasy RPG battle victory fanfare, short triumphant rising warm crystal bells with soft brass around 700 Hz, round and warm, light sparkle tail, no hiss, no voice
battle_lose 2 วิ: Mobile fantasy RPG battle defeat sound, three soft low warm crystal bell notes falling slowly, muted sorrowful magic shimmer fading out, gentle, not harsh, no voice
hit_* 0.5 วิ (สั้น เบา อย่าให้เสียงต่ำกว่า 250 Hz เป็นหลัก ใน prompt เวทเลี่ยงคำว่า magic sparkle crystal จะได้เสียงซ่าแหลม)
hit_blade: Mobile fantasy RPG sword hit on a monster, single quick crisp slash cut with a small soft impact, very short, soft and light, warm mid tone, dry, no reverb, clean, no voice
hit_heavy: Mobile fantasy RPG hammer hit on a monster, single short knock of a wooden mallet on thick leather and stone, punchy mid tone around 500 Hz, audible on small phone speakers, no bass, dry, no reverb, clean, no voice
hit_pierce: Mobile fantasy RPG arrow hit on a monster, single quick thin whip and a soft tight thud as the arrow sticks in, very short, soft and light, warm mid tone, dry, no reverb, clean, no voice
hit_magic_1: Mobile fantasy RPG magic bolt hit on a monster, single tiny warm crystal pop with a soft puff of sparkle, very short, soft and light, warm mid tone, dry, no reverb, clean, no voice
hit_magic_2 3 4: Game hit sound: single short round glass marimba pop, like a bubble bursting on soft skin, warm mid tone around 800 Hz, dry, one hit only, no shimmer, no hiss, no voice
hit_magic_1 ถึง 4 ผู้ใช้ไม่ชอบ ให้สร้างใหม่ (2026-12-30) ชุดใหม่คนละแนว ตัดเงียบหน้าออกแล้ว แบบ 7 8 ตัดเสียงต่ำออกด้วย:
hit_magic_5: water droplet plop with a soft punch, magical orb hitting target, mobile game, dry, no reverb, no voice
hit_magic_6: two quick soft plucked notes with a tiny pop, kalimba spell hit, mobile game, dry, no reverb, no voice
hit_magic_7: Game hit sound: short airy swoosh with a light snappy tap, soft wind spell, mid tone around 1000 Hz, no bass, starts immediately, dry, no voice
hit_magic_8: Game hit sound: single quick small flame burst, crisp airy fire puff with a snappy pop, bright mid tone around 1200 Hz, no bass, no rumble, starts immediately, dry, no voice
