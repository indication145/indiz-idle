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
ult_<ฮีโร่>_1 ถึง 4 = hero_<ฮีโร่>_up + _hit ต้นฉบับ A_1 A_2 B_1 B_2 ผ่าน ../prep_ult.py  ทุก prompt ต่อท้ายด้วย "fantasy RPG, clear on small phone speakers, no sub bass, no music, no voice"
hero_suriyan_upA .8 วิ: Greatsword igniting, flames roar up along the blade rising in pitch, ends at the peak
hero_suriyan_upB .8 วิ: Heavy sword swing winding up with a hot rising whoosh, ends at the peak
hero_suriyan_hitA 1.5 วิ: Giant flaming greatsword slash impact, sharp steel cut and fire burst, flames whooshing away, starts immediately
hero_suriyan_hitB 1.5 วิ: Blazing sun sword cleaves the ground, bright metal clang with a fiery explosion and crackling embers, starts immediately
hero_circe_upA .8 วิ: Fire spell circle spinning up, hot shimmering whoosh rising in pitch, ends at the peak
hero_circe_upB .8 วิ: Phoenix cry rising with a sweep of burning wings, ends at the peak
hero_circe_hitA 1.5 วิ: Column of fire erupting from a spell circle, roaring flame burst with a bright sizzling tail, starts immediately
hero_circe_hitB 1.5 วิ: Phoenix dives and explodes in flames, wing beat and fiery blast, bright crackle, starts immediately
hero_tharawadi_upA .8 วิ: Ocean wave gathering and rushing closer, rising in pitch, ends at the peak
hero_tharawadi_upB .8 วิ: Whirlpool spinning faster with a rising trident hum, ends at the peak
hero_tharawadi_hitA 1.5 วิ: Huge ocean wave crashes down, big bright splash and spray falling, starts immediately
hero_tharawadi_hitB 1.5 วิ: Crystal trident thrust into water, sharp ring and a water column bursting upward, starts immediately
hero_achilles_upA .8 วิ: Heavy bronze shield charge, rushing water and metal rising in pitch, ends at the peak
hero_achilles_upB .8 วิ: Galloping sea horses in the surf getting closer quickly, ends at the peak
hero_achilles_hitA 1.5 วิ: Bronze shield bash, solid metal clang with a wave splash, starts immediately
hero_achilles_hitB 1.5 วิ: Spear pierces armor, sharp metal strike with a powerful water burst, starts immediately
hero_orion_upA .8 วิ: Bow string drawn tight with a rising starry hum, ends at the peak
hero_orion_upB .8 วิ: Wooden longbow creaking as energy gathers, airy tone rising, ends at the peak
hero_orion_hitA 1.5 วิ: Bow release and fast glowing arrow whistle into a bright impact with twinkling tail, starts immediately
hero_orion_hitB 1.5 วิ: Volley of star arrows strike the ground, quick thuds and a bright airy burst, starts immediately
hero_artemis_upA .8 วิ: Twin crescent blades spinning faster, metallic whirring whoosh rising, ends at the peak
hero_artemis_upB .8 วิ: Forest wind and galloping stag hooves approaching quickly, ends at the peak
hero_artemis_hitA 1.5 วิ: Spinning crescent blade slash, quick clean metal slice with leaves swirling, starts immediately
hero_artemis_hitB 1.5 วิ: Twin blades cross cut, double sharp slash and a gust of wind, starts immediately
hero_lycaon_upA .8 วิ: Wolf growl building into a snarl, ends at the peak
hero_lycaon_upB .8 วิ: Short wolf howl rising with night wind, ends at the peak
hero_lycaon_hitA 1.5 วิ: Savage claw swipe tearing through armor, fast and punchy, starts immediately
hero_lycaon_hitB 1.5 วิ: Beast claw slash with a deep snarl and airy shadow burst, starts immediately
hero_selene_upA .8 วิ: Gentle moonlight rising, soft choir breath and harp glissando going up, soothing
hero_selene_upB .8 วิ: Soft feather wings opening with warm rising chimes, soothing
hero_selene_hitA 1.5 วิ: Healing light blooms, soft warm bell chord with a gentle airy glow, no impact, starts immediately
hero_selene_hitB 1.5 วิ: Angelic revival, soft harp chord and warm breathy choir swell fading, starts immediately
hero_hades_upA .8 วิ: Massive underworld stone gate grinding open, dark rising rumble in mid range, ends at the peak
hero_hades_upB .8 วิ: Ghostly whispers and souls rushing closer, rising in pitch, ends at the peak
hero_hades_hitA 1.5 วิ: Giant hellhound bite, snapping jaws with a vicious bark and dark blast, starts immediately
hero_hades_hitB 1.5 วิ: Ghost hands slam down, dark heavy impact with chains and hollow ghostly tail, starts immediately
hit_critA .6 วิ: Game critical hit accent, one very heavy punchy body impact, deep tight thud with a hard crack on top, dry, starts immediately, no tail
hit_critB .6 วิ: Game critical hit accent, one bright metallic clang, sharp sword strike ring, short and crisp, starts immediately, no long tail
hit_critC .6 วิ: Game critical hit accent, one short explosive spark burst, crackling pop with fiery sizzle, punchy, starts immediately, no tail
hit_critD .6 วิ: Game critical hit accent, one vicious fast blade slash tearing through, sharp aggressive slice, dry, starts immediately, no tail
hit_critE .6 วิ: Game critical hit accent, one brutal punch impact with a loud snappy crack, mid range smack audible on phone speakers, little bass, starts immediately, no tail (ใช้แทน critA ที่เบสต่ำจนมือถือไม่ได้ยิน) เตรียมด้วย prep_crit.py
battle_boss_5 = battle_boss_4 เปิดเบาลงในแท็บเสียง (ผู้ใช้บอกว่าเสียงบอสมาดังไป)
battle_boss_6 7 1.6 วิ: Mobile fantasy RPG boss appears, soft distant horn swell, two gentle low-mid notes with slow fade in, faint dark crystal shimmer, calm but ominous, quiet, no hard attack, no drum, no sub bass, no voice
battle_boss_8 9 1.6 วิ: Mobile fantasy RPG boss warning, soft muted dark bell toll with airy breathy whoosh, mysterious, gentle, low intensity, warm mid range, short tail, no drum, no sub bass, no voice
เสียงตีรายฮีโร่ .6 วิ (2026-12-30) a-d = แนว เตรียมด้วย prep_hero.py เป็นแบบ 1-4 (แนวที่ใช้อยู่ที่ USE ในสคริปต์):
hit_thetis_a: Game hit sound: single soft plucked harp string with a tiny watery ripple, pearl harp attack, warm mid tone around 900 Hz, starts immediately, dry, no reverb, no voice
hit_thetis_b: Game hit sound: one quick harp pluck landing as a small water splash, ocean music spell, bright mid tone, starts immediately, dry, no bass, no voice
hit_elf_water_a: Game hit sound: single small bubble popping, cute water spirit, round mid tone around 1000 Hz, starts immediately, dry, no reverb, no voice
hit_elf_water_b: Game hit sound: tiny water squirt splat on a target, light wet splash, mid tone, starts immediately, dry, no bass, no voice
hit_chloris_a: Game hit sound: soft leaves and flower petals whipping past with a light snappy tap, nature spell, mid tone around 1000 Hz, no bass, starts immediately, dry, no voice
hit_chloris_b: Game hit sound: single warm wooden kalimba note with a tiny leaf rustle, flower spell hit, starts immediately, dry, no reverb, no voice
hit_dionysus_a: Game hit sound: grape juice splashing on a target, juicy wet splat, mid tone, starts immediately, dry, no bass, no voice
hit_dionysus_b: Game hit sound: plump grapes squished with a woody vine snap, juicy pop, mid tone around 900 Hz, starts immediately, dry, no bass, no voice
hit_chandra_a: Game hit sound: dark moon magic orb bursting, short airy whoomp with a hollow glassy pop, mysterious, mid tone around 700 Hz, no deep bass, starts immediately, dry, no voice
hit_chandra_b: Game hit sound: short mystical spell zap, soft phasey arcane pulse hitting a target, mid tone around 900 Hz, no hiss, starts immediately, dry, no voice
hit_selene_a: Game hit sound: single soft warm hand bell tap, gentle moonlight hit, mid tone around 900 Hz, very short, starts immediately, dry, no hiss, no voice
hit_selene_b: Game hit sound: gentle beam of light touching a target, soft airy hum pulse with one small glass bell note, short, starts immediately, dry, no bass, no voice
hit_asteria_a: Game hit sound: small shooting star landing, quick falling pitch zip into a tiny bright twinkle pop, starts immediately, dry, no hiss, no bass, no voice
hit_asteria_b: Game hit sound: two very quick celesta notes like a tiny star sparkling, mid high tone, short, starts immediately, dry, no reverb, no hiss, no voice
hit_elf_moon_a: Game hit sound: tiny cute glass ping, little moon spirit light bolt, clear tone around 1200 Hz, very short, starts immediately, dry, no hiss, no voice
hit_elf_moon_b: Game hit sound: small soft light pew ending in a round pop, cute fairy magic shot, mid tone, very short, starts immediately, dry, no bass, no voice
hit_chandra_c: Game hit sound: hollow glass orb popping with a soft dark echo tail, like a low singing bowl tapped, mid tone around 700 Hz, no bass, no boom, no hiss, starts immediately, dry, no voice
hit_chandra_d: Game hit sound: short synth arcane pluck bending down in pitch, mysterious moon spell hit, mid tone around 600 Hz, no bass, no hiss, starts immediately, dry, no voice
hit_selene_c: Game hit sound: single vibraphone note with soft mallet, gentle warm mid tone around 800 Hz, very short, starts immediately, dry, no high frequencies, no hiss, no voice
hit_asteria_c: Game hit sound: two very quick rising toy celesta notes with soft mallets, round mid tone around 1300 Hz, very short, starts immediately, dry, no hiss, no voice
เสียงอัลติ SR 11 ตัว (2026-12-30) ใช้กติกาเดียวกับ SSR ข้างบน เตรียมด้วย prep_ult.py <id>:
hero_chandra_upA .8 วิ: Falling star streaking down from the night sky, airy whistle rushing closer, ends at the peak
hero_chandra_upB .8 วิ: Dark moon spell gathering, hollow mystical shimmer rising in pitch, ends at the peak
hero_chandra_hitA 1.5 วิ: Meteor strikes the ground, punchy rocky blast with sparkling star debris, starts immediately
hero_chandra_hitB 1.5 วิ: Arcane star explosion, glassy crystal burst with an airy magical whoomp, starts immediately
hero_phana_upA .8 วิ: Many bow strings released together, arrows whooshing upward, rising in pitch, ends at the peak
hero_phana_upB .8 วิ: Forest wind rushing through leaves with a longbow drawn tight, rising, ends at the peak
hero_phana_hitA 1.5 วิ: Rain of arrows striking wood and ground, rapid sharp thuds in quick succession, starts immediately
hero_phana_hitB 1.5 วิ: Storm of arrows whistling down and landing, fast whooshes with crisp impacts and leaves flying, starts immediately
hero_pan_upA .8 วิ: Thick vines and roots growing fast, creaking wood rising in pitch, ends at the peak
hero_pan_upB .8 วิ: Forest leaves swirling together with a rustic pan flute breath rising, ends at the peak
hero_pan_hitA 1.5 วิ: Giant tree roots burst from the ground and lock together into a wooden wall, solid woody thump and creak, starts immediately
hero_pan_hitB 1.5 วิ: Living forest shield closes, dense leaves rustle with a warm hollow wood knock and soft magical glow, starts immediately
hero_thetis_upA .8 วิ: Pearl harp glissando rising like a gentle wave, soothing
hero_thetis_upB .8 วิ: Bubbles rising through clear water with a soft swelling shimmer, soothing
hero_thetis_hitA 1.5 วิ: Harp chord blooming with a gentle ocean wave, protective water bubble forms, warm and soothing, no impact, starts immediately
hero_thetis_hitB 1.5 วิ: Magic water shield wraps around, smooth watery whoosh with soft ringing pearl bells, no impact, starts immediately
hero_nyx_upA .8 วิ: Large scythe swung in a wide circle, dark airy whoosh rising, ends at the peak
hero_nyx_upB .8 วิ: Shadows sucked inward, reversed hollow wind rising in pitch, ends at the peak
hero_nyx_hitA 1.5 วิ: Huge scythe slash, long sharp metal slice through darkness with a hollow night wind tail, starts immediately
hero_nyx_hitB 1.5 วิ: Eclipse slash, crisp blade cut followed by a dark shadow burst and eerie shimmer, starts immediately
hero_eos_upA .8 วิ: Sunrise light growing, warm shimmering bells rising, soothing
hero_eos_upB .8 วิ: Gentle morning breeze with a soft rising harp and tiny bird chirps, soothing
hero_eos_hitA 1.5 วิ: Golden dawn light blooms, warm radiant bell chord with a soft airy glow, uplifting, no impact, starts immediately
hero_eos_hitB 1.5 วิ: Sun rays spread out, bright gentle chime cascade with a warm breath of flame, no impact, starts immediately
hero_proteus_upA .8 วิ: Water serpent swimming fast toward the listener, rushing water rising in pitch, ends at the peak
hero_proteus_upB .8 วิ: Sea serpent hiss building with swirling water, ends at the peak
hero_proteus_hitA 1.5 วิ: Giant water serpent sweeps across, powerful rushing water torrent with a big splash, starts immediately
hero_proteus_hitB 1.5 วิ: Sea dragon bites and crashes in a wave, wet snarl and heavy splash, starts immediately
hero_prometheus_upA .8 วิ: Heavy iron chains shooting up from the ground, fast metal rattling rising, ends at the peak
hero_prometheus_upB .8 วิ: Torch flame flaring up with hot chain links clinking faster, ends at the peak
hero_prometheus_hitA 1.5 วิ: Burning chains snap tight around an enemy, heavy metal chain clank with a fire burst, starts immediately
hero_prometheus_hitB 1.5 วิ: Fire eagle screech tears the chains apart, metal links breaking and flames bursting, starts immediately
hero_medea_upA .8 วิ: Old spellbook pages fluttering faster and faster in the wind, rising, ends at the peak
hero_medea_upB .8 วิ: Whispery dark fire magic swirling around paper pages, rising in pitch, ends at the peak
hero_medea_hitA 1.5 วิ: Burning book pages ignite all at once, crackling paper fire burst with a sharp whoosh, starts immediately
hero_medea_hitB 1.5 วิ: Fire dragon coils and erupts, fierce flame roar with crackling embers, starts immediately
hero_dionysus_upA .8 วิ: Grape juice pouring and swirling in a golden goblet, bubbly and rising in pitch, cheerful
hero_dionysus_upB .8 วิ: Vines curling with a light tambourine shake rising, festive
hero_dionysus_hitA 1.5 วิ: Joyful splash of juice from a golden cup, bright goblet ring with a juicy stream splash and warm healing sparkle, starts immediately
hero_dionysus_hitB 1.5 วิ: Festive nature blessing, tambourine hit with leafy vines and a warm wooden flute flourish, starts immediately
hero_atlas_upA .8 วิ: Giant stone globe lifted slowly with grinding stone and a starry hum rising, ends at the peak
hero_atlas_upB .8 วิ: Cosmic energy gathering, deep airy choir hum rising with twinkling stars, ends at the peak
hero_atlas_hitA 1.5 วิ: Dome of stars locks into place overhead, solid resonant stone and crystal thud with a wide shimmering tail, starts immediately
hero_atlas_hitB 1.5 วิ: Celestial shield opens, big glassy resonance with a warm cosmic whoosh, starts immediately

== ดนตรีพื้นหลัง 2026-12-31 (ElevenLabs Music ผ่าน gen_music.sh ต้นฉบับ music/<ชื่อ>.mp3 ทำวนด้วย prep_music.py) ต่อท้ายทุก prompt: steady energy from the first second to the last, no intro, no fade out, no ending, no vocals, no big climax, pleasant to loop for hours, clear on small phone speakers
field_1 60 วิ: Instrumental background music for a fantasy RPG battlefield, light adventurous orchestra with harp, pizzicato strings, flute and soft hand drums, ancient Greek flavor, 110 BPM (ท้าย prompt ต่างเล็กน้อย)
field_2 52 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, acoustic guitar, glockenspiel and driving light drum kit, 125 BPM, major key
field_3 52 วิ: Instrumental background music for a fantasy RPG battlefield, retro 16-bit pixel game chiptune mixed with real harp and strings, catchy cheerful melody, 120 BPM
menu_1 52 วิ: Instrumental background music for the main menu of a fantasy RPG, calm and elegant, solo harp, soft strings, warm flute, gentle bells, ancient Greek temple at night under the moon, 80 BPM
menu_2 52 วิ: Instrumental background music for the main menu of an anime fantasy RPG, warm felt piano, soft strings, light celesta, cozy and hopeful, 85 BPM
menu_3 52 วิ: Instrumental background music for the main menu of a pixel art fantasy RPG, soft chiptune with music box, lyre and airy pads, relaxed and dreamy, 90 BPM
boss_1 52 วิ: Instrumental boss battle music for a fantasy RPG, epic orchestra, pounding taiko drums, fast staccato strings, heroic brass, dark minor key, ancient Greek myth, 140 BPM
boss_2 52 วิ: Instrumental boss battle music for an anime fantasy RPG, symphonic rock with electric guitar riffs, violin melody, fast drums, minor key, thrilling, 150 BPM
boss_3 52 วิ: Instrumental boss battle music for a pixel art RPG, retro 16-bit chiptune mixed with orchestral strings and timpani, tense and fast, minor key, 145 BPM

== ดนตรีรอบ 2 2026-12-31 (46 วิ ใช้ 575 เครดิตต่อเพลง) ผู้ใช้ให้เพิ่มตามแนวที่ชอบ และแยกสนามรบตามบท (ต่อท้ายเหมือนรอบแรก)
day_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, acoustic guitar and flute, green meadow with ancient ruins and a waterfall forest, cheerful, major key, 122 BPM
coast_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, marimba, steel-string guitar and breezy flute, sunset beach and floating water village, sunny and playful, major key, 118 BPM
night_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, celesta, mysterious harp and violin melody, moonlit silent city and eclipse palace, mystical, minor key, 120 BPM
desert_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, oud, darbuka hand drums and duduk-like woodwind, desert with abandoned temple, adventurous, phrygian mode, 118 BPM
snow_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, sleigh bells, glockenspiel and soaring violin, snowy mountain peak and ice temple, crisp and majestic, 120 BPM
forge_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, anvil percussion, low brass and electric guitar, volcanic lava forge of the gods, powerful, minor key, 126 BPM
olympus_1 46 วิ: Instrumental background music for a fantasy RPG battlefield, bright heroic anime RPG style, staccato strings, light brass, driving light drum kit, noble horns, harp glissando and bright bells, floating island of Olympus in the sky, glorious, major key, 124 BPM
menu_4 46 วิ: Instrumental background music for the main menu of a fantasy RPG, calm and elegant, ancient Greek mood, solo lyre and soft strings, warm oboe melody, 76 BPM
menu_5 46 วิ: Instrumental background music for the main menu of a fantasy RPG, calm and elegant, ancient Greek mood, harp arpeggios, alto flute and warm cello, starry night temple, 82 BPM
menu_6 46 วิ: Instrumental background music for the main menu of a fantasy RPG, calm and elegant, ancient Greek mood, harp with gentle bells, soft hand drum and flute duet, dawn over the sea, hopeful, 88 BPM
boss_4 46 วิ: Instrumental boss battle music for an anime fantasy RPG, symphonic rock, distorted electric guitar riffs, fast drums, thrilling, minor key, violin melody and brass stabs, 152 BPM
boss_5 46 วิ: Instrumental boss battle music for an anime fantasy RPG, symphonic rock, distorted electric guitar riffs, fast drums, thrilling, minor key, epic orchestra strings and pipe organ, 145 BPM
boss_6 46 วิ: Instrumental boss battle music for an anime fantasy RPG, symphonic rock, distorted electric guitar riffs, fast drums, thrilling, minor key, fast violin and flute duel over galloping double kick drums, 160 BPM

== เพลงหน้าเข้าเกมและฉากสู้ 2026-12-31 (ElevenLabs Music 75 วิ ร็อกอนิเมะ 172 BPM แต่งใหม่ทั้งหมด) ใส่ในเกมด้วย make_bgm.py
login_6: ร็อกอนิเมะ 172 BPM ร้องไทย เนื้อแต่งใหม่ (generation wYqXzxxZYdgIMCt7hq1d)
login_7: ดนตรีล้วน ใช้แบบ 6 เป็นต้นแบบ แต่ได้ทำนองใหม่ ไม่ใช่เพลงเดียวกัน (generation xTVplFCdTAIIHSZvE1cC)
login_8: สไตล์แบบ 6 ดนตรีล้วน กีตาร์นำ (generation xYh8jUbkforixyhRgajd)
login_9: สไตล์แบบ 6 ดนตรีล้วน ไวโอลินนำ (generation nZu0nHtxPkFNbTJlJlE8)
login_10: สไตล์แบบ 6 ร้องไทย เนื้อใหม่ (generation t5V0fP7sCaKBA0FoPhOm)
login_11: แบบ 6 ตัดเสียงร้องออกด้วย Demucs (htdemucs) ในเครื่อง = เพลงเดิมลบเสียงร้อง ไม่ได้สร้างใหม่

== อัลติ R กับ N 2026-12-31 (hero_<id>_<up|hit><A|B> อย่างละ 2 แบบ รวมพลัง .8 วิ ระเบิด 1.5 วิ ต่อท้ายว่า: fantasy RPG, clear on small phone speakers, no sub bass, no music, no voice)
chloris upA: Flower buds opening one after another with soft petals fluttering, warm gentle shimmer rising in pitch, ends at the peak
chloris upB: Soft leaves rustling and tiny wooden chimes climbing upward, ends at the peak
chloris hitA: Healing blossom bloom, warm soft bell chord with fluttering petals and gentle leaf rustle, soothing, starts immediately
chloris hitB: Garden springs to life, gentle breeze with bamboo chimes and small birds, soothing healing sparkle, starts immediately
triton upA: Water swirling fast around twin blades, rising splashy whoosh, ends at the peak
triton upB: Two swords drawn with a wet rising swish, ends at the peak
triton hitA: Quick sharp sword slash through water, crisp steel cut with a bright splash, short, starts immediately
triton hitB: Fast whirlpool blade cut, wet slicing swish with spraying droplets, short, starts immediately
hestia upA: Fuse burning and sizzling faster, sparks crackling, ends at the peak
hestia upB: Firework rocket whistling upward, rising in pitch, ends at the peak
hestia hitA: Firework bomb explosion, punchy bang followed by crackling glitter sparks, starts immediately
hestia hitB: Alchemy fire flask bursts, glass shatter with fiery pop and colorful sparkling crackles, starts immediately
hephaestus upA: Heavy war hammer swung overhead, deep rising metal whoosh, ends at the peak
hephaestus upB: Forge bellows blowing hot air, glowing metal humming louder, ends at the peak
hephaestus hitA: Giant forge hammer smashes the ground, loud anvil clang with cracking rock, starts immediately
hephaestus hitB: Volcanic ground eruption, stone slabs bursting upward with lava splashes and rock debris, starts immediately
hypnos upA: Dreamy soft wind swirl with a slow music-box shimmer rising, ends at the peak
hypnos upB: Sleepy magical breath inhaling, airy moonlit hum swelling, ends at the peak
hypnos hitA: Sleep spell lands, soft muffled magic poof with a descending dreamy celesta shimmer, starts immediately
hypnos hitB: Moonlight lullaby spell, bright small temple bell struck once with a soft airy whoomp and slow fading music-box twinkle, mid-high pitch, starts immediately
atalanta upA: Throwing axe spinning up, fast rhythmic whirring blades rising, ends at the peak
atalanta upB: Huntress winding up a throw, leaves swirling with a rising whoosh, ends at the peak
atalanta hitA: Spinning axe chops into the target, crisp blade whir and solid wooden chop, short, starts immediately
atalanta hitB: Heavy axe cleave with a feral bear claw swipe, crunchy cutting impact, short, starts immediately
glaucus upA: Heavy iron chain swinging around faster and faster, rattling whoosh, ends at the peak
glaucus upB: Ship anchor hauled up from the sea, chain clanking with rising water, ends at the peak
glaucus hitA: Giant iron anchor crashes down, massive metal clank with chain rattle and big water splash, starts immediately
glaucus hitB: Huge ocean wave slams with a heavy anchor thud, foamy splash and creaking iron, starts immediately
asteria upA: Twinkling stars gathering, tiny glass chimes rising in pitch, ends at the peak
asteria upB: Shooting star streaking closer, bright airy whistle with stardust, ends at the peak
asteria hitA: Shower of falling stars landing, sparkling crystal bursts with soft magical impacts, starts immediately
asteria hitB: Wishing star bursts, bright glockenspiel glitter with a warm airy cosmic whoomp, starts immediately

== เสียงพูดแอมฟิไทรต์ 2027-01-02 (Text to Speech eleven_v3 language_code th stability .5 output pcm_48000) ตัดด้วย prep_voice2.py
say (แบบ 1 3 5 7): [commanding, powerful battle cry] สมุทร จงคำราม!
cry (แบบ 2 4 6 8): [short battle shout] ย้า! [pause] [commanding, powerful] สมุทร จงคำราม!  (สร้าง 4 เทค seed 1-4 ใช้เทคที่สั้นสุด: aoi 1 zazee 4 khem 4 lily 3)
นักพากย์: aoi xjNxaM8K3j5cMpd9di17, zazee cDwJWdbT69YDz7FxcN7I, khem En81wtoi0r2WEiUlDTwo, lily pFZP5JQG7iQjIQuC4Bku
รอบ 2 แนวสดใส (แบบ 9-18 อย่างละ 3 เทค seed 11-13 ใช้เทคที่สั้นสุด ค่าเดิม):
say: [bright, energetic, excited battle cry] สมุทร จงคำราม!
cry: [bright energetic battle shout] ย้า! [pause] [excited, powerful] สมุทร จงคำราม!
9-10 khem, 11-12 bamboo scgU6ZJiWEWXd0MseTzb, 13-14 chompoo 94SpWO3E5QCOpUNn5J05, 15-16 marwell fDkWFUaAfGHOA27ybIHw, 17-18 rung 9q4mbZC1oAEl3JVyElmO

== เสียงพูด SSR ที่เหลือ 2027-01-02 (ค่าเดียวกับแอมฟิไทรต์ นักพากย์ละ 2 แบบ เรียง say cry อย่างละ 3 เทค เซอร์ซี seed 21-23 ตัวอื่น 1-3) เซอร์ซีกับเซเลเน่ตัดด้วย CRY=1
circe aries eQDXPUgffowqnRiLHp1M, orn wwyecXqn9Jcny1iriCQT, joy qNP8gcHfBoprid4FG5u6, zazee cDwJWdbT69YDz7FxcN7I, ploy 0sPnRRCWw7m7D9d32tp5, marwell fDkWFUaAfGHOA27ybIHw
  say: [seductive, confident, powerful witch casting a spell] เพลิงสุริยะ จงผลาญ!  cry: [short wicked laugh] ฮะฮ่า! [pause] [commanding, powerful witch] เพลิงสุริยะ จงผลาญ!
  ploy กับ marwell say: [bright, energetic, excited battle cry] ...  cry: [bright energetic battle shout] ย้า! [pause] [excited, powerful] ...
orion natta HavG8CbRfwbBGr7ODoef, jeera gIp818B2RBqPaQprWki6, punya SgSoBOUAh0Dya9ECa1vz, pure mAO6sZf8ouScdUAF5UCh
  say: [cool, confident, heroic battle cry] ดวงดาว จงร่วงหล่น!
  cry: [short battle shout] ฮ่า! [pause] [confident, powerful] ดวงดาว จงร่วงหล่น!
lycaon dara sicANd5TI81O5vEUpbE9, thanakarn aTRclOLKHVr9IdEjKoBd, mek SM3E1sNg6mdrBZPBWDDr, ham KweYBDvFRBxyw4W6LgGm
  say: [feral, savage, growling battle cry] ฉีกกระชาก ให้ขาดวิ่น!
  cry: [fierce beast roar] ก๊าซ! [pause] [savage, growling, powerful] ฉีกกระชาก ให้ขาดวิ่น!
achilles duang jucSqawHKM1rUNf78oZQ, mogul k4CUDwtFMTKqVsr4eWgx, zie bcdIY58WBBzAMmef52NW, film zJMi1TMBhFwUON5PDPXl
  say: [proud, heroic, powerful battle cry] ข้าคือ ผู้ไร้พ่าย!
  cry: [short battle shout] ย้า! [pause] [proud, heroic, powerful] ข้าคือ ผู้ไร้พ่าย!
selene luna qnMcmMhtPAuyxmKOREwd, aoi xjNxaM8K3j5cMpd9di17, noon 32zqQlhck0djKKcStLSB, nora YxiiCYXeYiHk51qIs59P
  say: [gentle, holy, graceful, clear] จันทรา จงเยียวยา!
  cry: [gentle, tender] ตื่นเถิด [pause] [holy, graceful, uplifting] จันทรา จงเยียวยา!
artemis rung 9q4mbZC1oAEl3JVyElmO, khem En81wtoi0r2WEiUlDTwo, beam UjBxWv1V7fV0cO58n675, thrisha X7TtRynXWwJOYbYkfL7B
  say: [fierce, bright, confident huntress battle cry] การล่า เริ่มแล้ว!
  cry: [bright energetic battle shout] ย้า! [pause] [fierce, confident] การล่า เริ่มแล้ว!

== เสียงพูด SSR รอบ 2 2027-01-02 ตามโน้ตผู้ใช้ (ค่าเดิม อย่างละ 3 เทค seed 1-3 ตัดด้วย CRY=1) orion 9-14 selene 9-14 achilles 9-14 = อเวค  artemis lycaon 9-14 = ปกติ 15-20 = อเวค  แบบ 1-8 ของ artemis lycaon ไม่ใช้แล้ว
orion_awake
  s1 HavG8CbRfwbBGr7ODoef say: [cool, confident, heroic battle cry] หมื่นดารา จงถล่มฟ้า!  cry: [short battle shout] ฮ่า! [pause] [confident, powerful] หมื่นดารา จงถล่มฟ้า!
  s2 HavG8CbRfwbBGr7ODoef say: [cool, confident, heroic battle cry] ศรเทพดารา ทะลวงนภา!  cry: [short battle shout] ฮ่า! [pause] [confident, powerful] ศรเทพดารา ทะลวงนภา!
  s3 HavG8CbRfwbBGr7ODoef say: [cool, confident, heroic battle cry] จบสิ้นกัน ใต้แสงดาว!  cry: [short battle shout] ฮ่า! [pause] [confident, powerful] จบสิ้นกัน ใต้แสงดาว!
selene_awake
  s1 qnMcmMhtPAuyxmKOREwd say: [gentle, holy, graceful, clear] แสงจันทร์ จงคืนชีวา!  cry: [soft warm breath] อา [pause] [holy, uplifting, powerful] แสงจันทร์ จงคืนชีวา!
  s2 qnMcmMhtPAuyxmKOREwd say: [gentle, holy, graceful, clear] ปีกจันทรา จงโอบอุ้ม!  cry: [soft warm breath] อา [pause] [holy, uplifting, powerful] ปีกจันทรา จงโอบอุ้ม!
  s3 qnMcmMhtPAuyxmKOREwd say: [gentle, holy, graceful, clear] ตื่นขึ้นเถิด ผู้กล้าของข้า!  cry: [soft warm breath] อา [pause] [holy, uplifting, powerful] ตื่นขึ้นเถิด ผู้กล้าของข้า!
achilles_awake
  s1 zJMi1TMBhFwUON5PDPXl say: [proud, heroic, powerful battle cry] อาชาคลื่น จงทะยาน!  cry: [short battle shout] ย้า! [pause] [proud, heroic, powerful] อาชาคลื่น จงทะยาน!
  s2 zJMi1TMBhFwUON5PDPXl say: [proud, heroic, powerful battle cry] ไม่มีผู้ใด ขวางข้าได้!  cry: [short battle shout] ย้า! [pause] [proud, heroic, powerful] ไม่มีผู้ใด ขวางข้าได้!
  s3 zJMi1TMBhFwUON5PDPXl say: [proud, heroic, powerful battle cry] มหาสมุทร จงตามข้า!  cry: [short battle shout] ย้า! [pause] [proud, heroic, powerful] มหาสมุทร จงตามข้า!
artemis
  s1 9q4mbZC1oAEl3JVyElmO say: [bright, cheerful, confident huntress battle cry] ดาบจันทร์ จงร่ายรำ!  cry: [bright energetic battle shout] ย้า! [pause] [bright, excited, confident] ดาบจันทร์ จงร่ายรำ!
  s2 9q4mbZC1oAEl3JVyElmO say: [bright, cheerful, confident huntress battle cry] เล็งไว้แล้ว ไม่พลาดแน่!  cry: [bright energetic battle shout] ย้า! [pause] [bright, excited, confident] เล็งไว้แล้ว ไม่พลาดแน่!
  s3 9q4mbZC1oAEl3JVyElmO say: [bright, cheerful, confident huntress battle cry] ตามข้ามา ออกล่ากัน!  cry: [bright energetic battle shout] ย้า! [pause] [bright, excited, confident] ตามข้ามา ออกล่ากัน!
artemis_awake
  s1 9q4mbZC1oAEl3JVyElmO say: [bright, powerful, triumphant huntress battle cry] กวางเทพ จงพุ่งทะยาน!  cry: [bright energetic battle shout] ฮ่า! [pause] [bright, powerful, triumphant] กวางเทพ จงพุ่งทะยาน!
  s2 9q4mbZC1oAEl3JVyElmO say: [bright, powerful, triumphant huntress battle cry] พงไพร จงขานรับข้า!  cry: [bright energetic battle shout] ฮ่า! [pause] [bright, powerful, triumphant] พงไพร จงขานรับข้า!
  s3 9q4mbZC1oAEl3JVyElmO say: [bright, powerful, triumphant huntress battle cry] หนีไม่พ้น หรอกนะ!  cry: [bright energetic battle shout] ฮ่า! [pause] [bright, powerful, triumphant] หนีไม่พ้น หรอกนะ!
lycaon
  jeera gIp818B2RBqPaQprWki6 say: [energetic, bright, confident young warrior battle cry] กรงเล็บจันทรา จงฟาดฟัน!
  punya SgSoBOUAh0Dya9ECa1vz say: [energetic, bright, confident young warrior battle cry] กรงเล็บจันทรา จงฟาดฟัน!
  niran R2jbFwhp4f53bA4vxWp5 say: [energetic, bright, confident young warrior battle cry] กรงเล็บจันทรา จงฟาดฟัน!
  zie bcdIY58WBBzAMmef52NW say: [cool, calm, confident young warrior, clear voice] กรงเล็บจันทรา จงฟาดฟัน!
  tent Kc5ZqCsKkGCOr0HsRKFC say: [cool, calm, confident young warrior, clear voice] กรงเล็บจันทรา จงฟาดฟัน!
  ake JTfQv1rq84UdcXVunY5m say: [cool, calm, confident young warrior, clear voice] กรงเล็บจันทรา จงฟาดฟัน!
lycaon_awake
  jeera gIp818B2RBqPaQprWki6 say: [energetic, bright, confident young warrior battle cry] ราชันหมาป่า มาแล้ว!
  punya SgSoBOUAh0Dya9ECa1vz say: [energetic, bright, confident young warrior battle cry] ราชันหมาป่า มาแล้ว!
  niran R2jbFwhp4f53bA4vxWp5 say: [energetic, bright, confident young warrior battle cry] ราชันหมาป่า มาแล้ว!
  zie bcdIY58WBBzAMmef52NW say: [cool, calm, confident young warrior, clear voice] ราชันหมาป่า มาแล้ว!
  tent Kc5ZqCsKkGCOr0HsRKFC say: [cool, calm, confident young warrior, clear voice] ราชันหมาป่า มาแล้ว!
  ake JTfQv1rq84UdcXVunY5m say: [cool, calm, confident young warrior, clear voice] ราชันหมาป่า มาแล้ว!

== เสียงพูดอาร์เทมิส รอบ 3 2027-01-02 ผู้ใช้ขอโทนแบบเซอร์ซี (อย่างละ 3 เทค seed 1-3 CRY=1) แบบ 9-20 ไม่ใช้แล้ว
  21-26 ปกติ 30-35 อเวค = marwell fDkWFUaAfGHOA27ybIHw (คนเดียวกับเซอร์ซีแบบ 11-12) เรียง say cry ทีละประโยค  27-29 และ 36-38 = ploy 0sPnRRCWw7m7D9d32tp5 say อย่างเดียว
  say: [bright, energetic, excited battle cry] <ประโยค>  cry: [bright energetic battle shout] ย้า! [pause] [excited, powerful] <ประโยค>
  ปกติ: ดาบจันทร์ จงร่ายรำ! / เล็งไว้แล้ว ไม่พลาดแน่! / ตามข้ามา ออกล่ากัน!
  อเวค: กวางเทพ จงพุ่งทะยาน! / พงไพร จงขานรับข้า! / หนีไม่พ้น หรอกนะ!

== ธีอา 2027-01-02 อัลติ (gen_eleven.py อย่างละ 2 แบบ เตรียมด้วย prep_ult.py) รอผู้ใช้เลือก
hero_theia_upA .8 วิ: Warm sunlight gathering in a golden mirror, soft shimmering glass hum rising in pitch, soothing
hero_theia_upB .8 วิ: Crystal prism rising, gentle glassy chimes and a soft choir breath going up, soothing
hero_theia_hitA 1.5 วิ: Healing light beam bouncing between mirrors, bright quick glass pings then a warm radiant chord, no impact, starts immediately
hero_theia_hitB 1.5 วิ: Giant crystal prism splits light into a rainbow, sparkling glass harp sweep with warm angelic glow, no impact, starts immediately
เสียงพูด (eleven_v3 th stability .5 seed 1-3 ใช้เทคที่สั้นสุด): luna qnMcmMhtPAuyxmKOREwd, aoi xjNxaM8K3j5cMpd9di17, khem En81wtoi0r2WEiUlDTwo, ploy 0sPnRRCWw7m7D9d32tp5
  say: [warm, radiant, majestic goddess, powerful] แสงแห่งข้า จงเจิดจ้า!
  cry: [soft warm gasp] ฮ้า! [pause] [radiant, majestic, powerful] แสงแห่งข้า จงเจิดจ้า!
  ร่างอเวค (แบบ 9-12 ประโยคอย่างเดียว): [warm, radiant, majestic goddess, powerful, triumphant] + 9 luna 10 aoi 11 ploy (seed 2) เจ็ดแสง จงโอบกอด!  12 luna (seed 2) รุ่งอรุณ จงตื่นขึ้น!
