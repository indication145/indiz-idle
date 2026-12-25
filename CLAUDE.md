# Indiz Idle

เกม idle RPG + กาชา แนวพิกเซลอาร์ต ภาษาไทย เล่นบนเบราว์เซอร์ ตัวเกมอยู่ในโฟลเดอร์ `game/`

## การตอบ
- ตอบภาษาไทย สั้น เข้าใจง่าย
- แก้ไฟล์จริงให้เลย แล้วสรุปว่าแก้อะไร ไฟล์ไหน

## โครงสร้าง
- HTML/CSS/JavaScript ล้วน เปิด `game/index.html` แล้วเล่นได้ทันที ไม่ต้องติดตั้งอะไร
- `game/core.js` ระบบเกมล้วน ไม่ยุ่งกับหน้าจอ ตัวเลขสมดุลอยู่ใน `DATA`
- `game/view.js` วาดฉาก ตัวละคร เอฟเฟกต์ แถวและจำนวนเฟรมอยู่ในตาราง `SHEET`
- `game/ult.js` ภาพตอนใช้อัลติ: `ULT` = ท่าของแต่ละ `look`, `DRAW` = วิธีวาดเอฟเฟกต์แต่ละชนิด, `ultBack` = ฉากมืด วงเวท ดวงอาทิตย์/จันทร์ แถบภาพตัวละครคือ `cutin()` ใน `ui.js`
- `game/scene.js` ฉากหลังของด่าน (พารัลแลกซ์ แสง อากาศ)
- `game/ui.js` ปุ่ม เมนู การบันทึก (localStorage) เสียง
- ไอคอนเมนูเป็นภาพ PixelLab `game/assets/ic_<ชื่อ>.png` เรียกผ่าน `#i-ชื่อ` ใน `game/index.html` ต้นฉบับ `sprites/ui/pixellab_sheet1-2.png` เลือกช่องที่ `PICK` ใน `sprites/ui/make_icons.py` แล้วรันใหม่
- `game/assets/` ภาพที่เกมใช้

## หน้าจอ (UI)
- จอแนวตั้งแบบเกมมือถือ แนว League of Grimm: กรอบม่วงราตรี แผ่นเมนูสีเงิน (`.sheet` + `ui_frame.svg`) ป้าย `.plaque` ปุ่มริบบิ้น `.btn red|gold|blue|quiet` จอกว้างใช้กรอบเดิมกลางจอ (`--fw`)
- 5 หน้า: ฮีโร่ สมบัติ ผจญภัย แผนที่ อัญเชิญ เนื้อหาอยู่ใน `PANEL` ใน `game/ui.js` หน้าข้อมูลฮีโร่คือ `hero` แท็บย่อยอยู่ใน `SUB`
- ปุ่มหลักท้ายหน้าต่างยาวให้ใส่ใน `<div class="go">` (ค้างด้านล่างเสมอ) และห้ามใช้ `vh` กับความสูงหน้าต่าง เพราะบนมือถือจะจมใต้แถบเบราว์เซอร์
- ไอคอนทั้งหมดเป็น `<symbol id="i-...">` ใน `game/index.html` เรียกผ่าน `ico('ชื่อ')`
- หน้าฮีโร่ (`heroGrid` `heroCard` ใน `ui.js`): การ์ดเล็กแถวละ 4 (จอนอน 8) ออกแบบไว้สำหรับ 20 ตัวขึ้นไป แยกหมวดทีม สำรอง ยังไม่มี ชื่อฮีโร่ใหม่ควรยาวไม่เกิน "แอมฟิไทรต์"
- กรอบตามความหายาก: `rim(id)` ใน `ui.js` วาง `<i class="fr SSR">` ทับรูป ใช้ `frame_<ระดับ>` (การ์ด 3:4) และ `frame_<ระดับ>_sq` (ช่องจัตุรัส) สร้างจาก `py sprites/ui/make_frames.py` N R เป็น SVG วาดด้วยโค้ด SR SSR เป็น webp จากต้นฉบับ NovelAI `art/novelai/frame_<ระดับ>.png` ความหนาขอบปรับที่ `SIZE` (แถบของ SR ปรับที่ `BAR`) การ์ดในสนามรบ (`.lineup .fr`) วาดกรอบเป็นครึ่งบนกับครึ่งล่าง เพราะความสูงการ์ดเปลี่ยนตามจอ
- การ์ดฮีโร่: ร่างปกติใช้ `cover_<id>.webp` (พื้นใส) ร่างม่วง/แดงใช้ `art_<id>_<form>.webp`
- หน้าผจญภัยแบบ AFK Arena: แผนที่ทางเดินด่าน (`#map`) อยู่บน สนามรบอยู่ล่าง (`--arena` ตั้งใน `fit()`) ป้ายปุ่มสองข้างคือ `.rib` ในดันเจี้ยนหรือจอเตี้ยซ่อนแผนที่ (`#battle.nomap`) แล้วใช้สนามรบเต็มจอ แถบบอสเลื่อนตาม `view.hud`
- บทละ 10 ด่าน (`perBiome`) ชื่อด่านที่แสดงคือ `Core.stageName(n)` เช่น 2-7 แต่ในเซฟยังเป็นเลขเดียว จุดหมุดอยู่ที่ `ROAD` ใน `ui.js` วาดด้วย `drawMap()` แตะหมุดเปิด `nodeInfo()`
- ภาพแผนที่ `map_<id โซน>.webp` และหน้าบอสบนหมุด `map_boss_<บอส>.png` สร้างจาก `py sprites/screens/make_maps.py` ต้นฉบับ `art/novelai/map_<id โซน>.png` เปลี่ยนภาพต้องแก้ `ROAD` ให้ตรงทางเดิน เพิ่มโซนต้องเพิ่มทั้งภาพและ `ROAD`
- สนามรบสูงตามจอ: ส่วนเหนือฉาก 270 คือท้องฟ้าต่อเพิ่ม (`View.resize`, `TOP` ใน scene.js) พิกัด y จึงติดลบได้
- `sprites/` สไปรต์ต้นฉบับแยกตามท่า (ครบ 12 ตัว) สเปกอยู่ใน `sprites/README.txt`
- `art/` ภาพต้นฉบับ (เกมไม่ได้อ่านโดยตรง): `novelai/<id>_<base|purple|red>.png`, `pixellab/<id>/`, `poster/`, `concept/`
- `_archive/` เวอร์ชันเก่า ไม่มีอะไรใช้งาน
- ไฟล์ที่โหลดจาก PixelLab/NovelAI ให้เปลี่ยนชื่อแล้วเก็บเข้าโฟลเดอร์ข้างบน อย่าวางไว้ที่โฟลเดอร์นอกสุด

## ภาพ
- ฉาก 480x270 สไปรต์ฮีโร่ช่องละ 192x192 พื้นใส หันขวา เท้าอยู่ที่ y=159 จากขอบบน
- ลำดับแถว: idle, run, attack แสดงผลแบบ Nearest

## ฉากหลัง
- 6 ฉาก ฉากละ 5 ด่าน: `meadow` `forest` `beach` `village` `city` `eclipse` ชื่อฉากอยู่ใน `DATA.biomes[].scenes`
- ภาพ `game/assets/bg_<ฉาก>_<sky|cloud|far|hill|mid|gr|fg>.png` กว้าง 960 (sky 480) สูง 270 ขอบซ้ายขวาต่อกันได้ `fg` อยู่หน้าตัวละคร
- ภาพสร้างจาก `py sprites/scenes/make_scenes.py [ฉาก]` แสงและอากาศรายด่านแก้ที่ `moods` ใน `game/scene.js`

## มอนสเตอร์และบอส
- `m_<id>.png` ช่อง 96x96 เท้า y=86, `b_<id>.png` ช่อง 192x192 เท้า y=178 หันซ้าย แถว 0 idle แถว 1 attack
- จำนวนเฟรม ความเร็ว และเฟรมที่โดนเป้า อยู่ในตาราง `MON` ใน `game/view.js`
- ต้นฉบับจาก PixelLab อยู่ใน `sprites/monsters/raw/` เลือกเฟรมใน `sprites/monsters/make_monsters.py` แล้วรัน `py sprites/monsters/make_monsters.py`
- บอสดันเจี้ยน: `cyclops` `hydra` `medusa` (รูน) `cerberus` `kraken` `ladon` `sphinx` `typhon` (วัตถุดิบ) ภาพตั้งต้น `<id>_base.png` ตัดจาก `dungeon_bosses_raw1-2.png` ด้วย `cut_dungeon.py`

## ฮีโร่
- มี 12 ตัว ชื่อที่แสดงเป็นเทพกรีก แต่ id และชื่อไฟล์ของ 4 ตัวแรกยังเป็นชื่อไทยเดิม (เซฟผู้เล่นผูกกับ id) ห้ามเปลี่ยน
- แผนงานอยู่ใน `ROADMAP.md` ความหายากอยู่ที่ `rare` (N R SR SSR มีผลกับกาชาเท่านั้น) สายอยู่ที่ `cls` ใน `DATA.heroes` ชื่อสายอยู่ใน `DATA.classes`
- `suriyan` เฮลิออส นักดาบใหญ่ ธาตุไฟ: มี idle, run, attack
- `tharawadi` แอมฟิไทรต์ นักหอก ธาตุน้ำ: มี idle, run, attack
- `chandra` เฮคาตี จอมเวท ธาตุจันทร์: มี idle, run, attack
- `phana` โอไรออน นักธนู ธาตุไม้: มี idle, run, attack
- `pan` แพน ผู้พิทักษ์ป่า (สายป้องกัน ยั่วยุ) ธาตุไม้, `chloris` คลอริส หมอดอกไม้ (สายสนับสนุน รักษา) ธาตุไม้: ครบ 3 ท่า 3 ร่าง ความสูงแถบเลือดตั้งที่ `h` ใน `SHEET` ชีตคลอริสประกอบด้วย `py sprites/chloris/make_chloris.py` จาก `art/pixellab/chloris/v2/`
- สร้างตัวใหม่ใน PixelLab ต้องใส่ "very big head small body, tall full height figure" ใน prompt (ช่อง 128 มุม side) ไม่งั้นตัวเล็กกว่าเพื่อน ท่าใช้ทิศ south-east: `breathing-idle`, `running-6-frames`, โจมตีเขียนเอง (v3)
- `triton` ไทรทัน นักดาบคู่ (สายโจมตี) ธาตุน้ำ, `hestia` เฮสเทีย นักปรุงระเบิด (สายผสม) ธาตุไฟ: ครบ 3 ท่า 3 ร่าง
- `thetis` เธทิส นักพิณมุก (สนับสนุน โล่) ธาตุน้ำ, `nyx` นิกซ์ นักเคียว (ผสม) ธาตุจันทร์, `hephaestus` เฮเฟสตัส อัศวินค้อน (ป้องกัน) ธาตุไฟ, `selene` เซเลเน่ นักบวชจันทร์ (สนับสนุน ชุบชีวิต) ธาตุจันทร์: ครบ 3 ท่า 3 ร่าง
- เพิ่มฮีโร่ใหม่: ใส่ `DATA.heroes`, `SHEET`, `FACE`, ภาพ `h_` 3 ไฟล์ `cover_` `art_` 3 ไฟล์ `sk_` 3 ไฟล์ และเพิ่มใน `REAL`
- ทำภาพใหญ่ร่างปกติ: `py sprites/forms/new_cover.py <id> art/novelai/<id>_base.png [x,y ...]` จุด x,y คือช่องขาวที่ถูกล้อมไว้และต้องเจาะเพิ่ม (หาจุดด้วย `find_holes.py`) กรอบ `"x,y x,y x,y"` คือผ้าขาวที่ห้ามเจาะ ใช้กับ `new_art.py` ได้เหมือนกัน

## ทีม
- ลงสนามได้ 4 คน เก็บใน `s.team` เรียงหน้าไปหลังตามที่ผู้เล่นลากจัดเอง (ลำดับแนะนำคือ `game.lineUp`: สายป้องกัน > ตีใกล้ > ตีไกล คนใหม่แทรกด้วย `game.joinTeam` สคริปต์ที่เรียก `setTeam` ต้องเรียงเอง) จุดยืนอยู่ใน `DATA.slots` มอนสเตอร์ตีคนแรกที่ยังไม่ล้มก่อน
- เปลี่ยนทีมผ่าน `game.setTeam(ids)` เท่านั้น (เริ่มด่านใหม่ ใช้ระหว่างดันเจี้ยนไม่ได้) เซฟเก่าที่ไม่มีทีมจัดให้ใน `fixTeam` หน้าจัดทีมคือ `teamEdit()` ใน `ui.js`
- ทีมสำเร็จรูป 3 ทีม: `s.teams` และ `s.teamNo` (ทีมลงด่าน) บันทึกผ่าน `game.setTeams(teams, no)` ส่วน `s.team` คือทีมที่อยู่ในสนามตอนนี้ `startStage` สลับให้เองตอนเข้าออกดันเจี้ยน (`enterDungeon(id, f, ทีม)`) ห้ามแก้ `s.team` ตรงๆ
- พลังทีม แตะช่วยตี และปุ่มอัปทั้งทีม นับเฉพาะคนในทีม

## ธาตุและโบนัสทีม
- น้ำ > ไฟ > ไม้ > น้ำ จันทร์เป็นกลาง: `DATA.elements`, ตัวคูณ `DATA.elemMul`, ธาตุมอนสเตอร์ `DATA.monEl` (เพิ่มมอนสเตอร์ใหม่ต้องใส่ด้วย) คิดใน `strike()` และตอนมอนสเตอร์ตีใน `fight()`
- โบนัสทีมอยู่ใน `DATA.bonds` คำนวณที่ `game.bonds(ids)` รวมค่าที่ `bondSum` มีผลเฉพาะคนใน `s.team` ผ่าน `stat()` ถ้าแก้ทีมเองโดยไม่ผ่าน `setTeam` ต้องเรียก `runeChanged()` ให้ชีวิตสูงสุดตรง
- หน้าจอ: แถบโบนัสใน `teamEdit()` ตารางทั้งหมดใน `bondInfo()` ทดสอบ: `node --test tests/bonds.test.js`

## สกิล
- ฮีโร่ตัวละ 3 สกิล: `normal` โจมตีปกติ, `passive` พาสซีฟ, `ult` อัลติ ข้อมูลอยู่ใน `DATA.heroes.<id>.skills`
- อัลติประกอบจาก `do: ['hitAll', 'heal', ...]` ผลทั้งหมดอยู่ใน `EFFECT` พาสซีฟผสมจากค่าที่ลิสต์ไว้ใต้ `EFFECT` ใน `game/core.js` อย่าเช็กชื่อตัวละครในโค้ดสกิล
- `kind` = สีเอฟเฟกต์และธาตุ, `look` = ภาพอัลติ (`slash` `wave` `meteor` `rain` `vines` `bloom` `dance` `firework` `song` `eclipse` `quake` `moonbeam`), `shot` = เวลากระสุน (ภาพของ `look` อยู่ใน `game/ult.js` จังหวะระเบิดต้องตรงกับดาเมจที่ราววินาทีที่ .5) ป้ายสถานะเหนือหัวอยู่ใน `MARK` ของ `game/view.js`
- ทดสอบสกิล: `node --test tests/skills.test.js` จำลองสมดุลทีม: `node tests/balance.js id,id,id,id`
- ไอคอน 48x48: `game/assets/sk_<id>_<normal|passive|ult>.png` ต้นฉบับอยู่ใน `sprites/skills/`

## สมบัติและกาชา
- สมบัติ (`DATA.relics`) เป็นพาสซีฟทั้งทีม อัปด้วยทองเท่านั้น (`relicUp`) รูป `game/assets/relic_<id>.png` 60x60 ต้นฉบับ PixelLab อยู่ใน `sprites/relics/`
- สมบัติ 4 ชิ้นหลัง (`fang` `phoenix` `hourglass` `crown`) ปลดล็อกเมื่อฮีโร่ตัวใดก็ได้ถึงเลเวล `need` และใช้ `mul` (คูณทบต่อเลเวล) แทน `per` ถ้าปรับ `mul` หรือเอา `max` ออก ต้องจำลองช่วงเลเวล 500-1200 ใหม่ เพราะตัวเลขพุ่งจนเกินขีดจำกัดได้
- กาชาออกเฉพาะฮีโร่ (`grantHero`) ราคา อัตรา (`rates`) และการันตีอยู่ใน `DATA.pull` มีการันตี 2 แบบทำงานพร้อมกัน: ตัวใหม่ภายใน `pity` ครั้ง และ SSR ภายใน `ssr` ครั้ง กติกาตอนชนกันอยู่ใน `pullPool`
- กาชาแยกเป็นตู้ ตู้ละ 1 SSR: `DATA.banners` (id = SSR ประจำตู้) SR R N ออกได้ทุกตู้ ตู้ที่เลือกเก็บใน `s.banner` เปลี่ยนผ่าน `game.setBanner(id)` รายชื่อที่ออกได้คือ `game.bannerIds()` ตัวนับการันตีทั้งสองแบบใช้ร่วมกันทุกตู้
- เพิ่ม SSR ใหม่ต้องเพิ่มตู้ใน `DATA.banners` ด้วย และมีฉากหลัง `game/assets/bg_gacha_<id>.webp` (มีเทสต์จับทั้งสองอย่าง) ต้นฉบับ NovelAI 768x1344 อยู่ที่ `art/novelai/screen_gacha_<id>.png` วงประตูอยู่บนกลางภาพ แท่นอยู่ล่าง แปลงด้วย `py sprites/screens/make_screens.py`
- หน้าเข้าเกม (`#cover`): `bg_login_tall.webp` จอตั้ง `bg_login_wide.webp` จอนอนและข้างกรอบจอกว้าง ต้นฉบับ `art/novelai/screen_<ชื่อ>.png` แปลงด้วย `py sprites/screens/make_screens.py`
- ฉากเปิดกาชาอยู่ใน `game/summon.js` (คริสตัลไล่สีตามระดับ) การ์ดทีละตัวและเงาดำ SSR (`.lure`) อยู่ใน `doPull` ใน `ui.js` สีต้องไม่สูงกว่าระดับที่ได้จริง เพราะมีขายเพชร
- หน้าอัตราอ่านจาก `game.odds()` ตัวเดียวกับที่ใช้สุ่มจริง ห้ามพิมพ์ตัวเลขเอง เพราะมีขายเพชรด้วยเงินจริง
- ทางหาเพชร: ผ่านด่านใหม่, ภารกิจรายวัน (`DATA.quests` ปุ่มเพชรมุมขวาของสนามรบ), เลเวลผู้เล่น (`DATA.gemLevel`)
- ทดสอบ: `node --test tests/gacha.test.js` จำลองรายได้เพชร: `node tests/gems.js [นาทีต่อวัน] [จำนวนวัน]`

## รูนและดันเจี้ยน
- ต้นแบบคือระบบรูนของ Knights Chronicle ตัวเลขอยู่ใน `DATA.runes` (ชุด ออปชัน โอกาสตีบวก แปลง), `DATA.dungeons` (รูน 3 แห่ง มี `sets` ใช้ฉากเดิม, วัตถุดิบอัพดาว 5 แห่ง มี `mat`), `DATA.dungeon` (กุญแจ ความยากและโอกาสดาวของ 10 ชั้น)
- เซฟอยู่ใน `s.runes` ผลรวมรูนของฮีโร่อ่านผ่าน `game.runeStat(id)` (มีแคช: แก้รูนที่ใส่อยู่แล้วต้องเรียก `runeChanged()`) ดาเมจจากฮีโร่ต้องผ่าน `game.strike()` ไม่ใช่ `hit()` ไม่งั้นคริจากรูนไม่ทำงาน
- สองแบบแยกแท็บและแยกกุญแจ: `game.keys('rune'|'mat')` เก็บใน `s.runes` และ `s.matKeys` ชั้นที่ผ่านแล้วเก็บรวมใน `s.runes.floor` บอสมีเฉพาะของตัวเองทั้ง 8 แห่ง ตั้งที่ `boss` `bossName` `mons` (id ดันเจี้ยนห้ามเปลี่ยน เซฟผูกไว้)
- ระหว่างสู้ดันเจี้ยน `game.dg = { id, f }` ความยากอ่านจาก `game.level()` ไม่ใช่ `s.stage`
- หน้าตาดันเจี้ยนแนว Knights Chronicle: แบนเนอร์ `dgBan` > หน้าเลือกชั้น `dgInfo` > หน้าเตรียมสู้ `floorInfo` กรอบทอง `ui_gold.svg` ภาพแบนเนอร์ `game/assets/dg_<บอส>.webp` 960x384 (บอสอยู่ซ้าย ขวาเว้นให้ชื่อ) ต้นฉบับ NovelAI 1280x512 อยู่ที่ `art/novelai/banner_<บอส>.png` แปลงด้วย `py sprites/dungeon/make_banners.py [บอส]`
- หน้าจอ: `PANEL.dungeon`, `PANEL.mats` (วาดด้วย `dgPanel`), `PANEL.runes`, `SUB.rune` ตราชุดคือไอคอน `i-s-<ชุด>` ตัดจากรูปรูนใน `make_runes.py` แล้วรัน `make_icons.py` ต่อ
- รูปรูน `game/assets/rune_<ชุด>_<สี>.png` 60x60 ต้นฉบับ PixelLab (แดง) อยู่ใน `sprites/runes/` ตัดและย้อมสีด้วย `py sprites/runes/make_runes.py`
- ปุ่มใส่อัตโนมัติ: `game.autoEquip(id)` เลือกจากคะแนน `runeScore` ใช้เฉพาะเม็ดว่างกับของตัวเอง
- โบนัสชุด: นับจาก `game.runeSets(id)` รวมเข้า `runeSum` เอง หน้าตารางคือ `setInfo()` แถบความคืบหน้าคือ `setChip()` ใน `ui.js`

## ร้านค้า
- แพ็กและสิทธิ์พรีเมียมอยู่ใน `DATA.shop`, `DATA.premium` ให้ของผ่าน `game.deliver(id, เลขใบเสร็จ)` หน้าจอคือ `PANEL.shop`
- จ่ายด้วยพร้อมเพย์ผ่าน Stripe: `server/server.js` สร้างรายการและยืนยันยอด, `game/pay.js` คุยกับเซิร์ฟเวอร์, `collect()` ใน `ui.js` รับของ วิธีเปิดใช้อยู่ใน `server/README.md`
- ไม่มีเซิร์ฟเวอร์: เปิดจากไฟล์/localhost เป็นโหมดทดสอบ บนเว็บปุ่มซื้อปิด ห้ามใส่คีย์ลับใน `game/`
- ทดสอบเซิร์ฟเวอร์: `npm test` ใน `server/`

## สมาชิก (CBT)
- เว็บจริงใช้ Supabase (แผนฟรี): `supabase/setup.sql` มีตารางและฟังก์ชัน `indiz_*` ทั้งหมด แก้แล้วต้องวางรันใหม่ใน SQL Editor ที่อยู่กับ Publishable key อยู่ใน meta `indiz-supabase` `indiz-supabase-key` ของ `game/index.html` (ห้ามใส่ Secret key) เปิดจากไฟล์หรือ localhost จะไม่ต่อ Supabase ทดสอบ: ดูหัวไฟล์ `supabase/test.js`
- ใช้แค่อีเมล ไม่มีรหัสผ่าน: `game/member.js` คุยกับ `/api/member/` ใน `server/server.js` หน้าจอคือ `signup()` `join()` `sync()` ใน `ui.js` ไม่มีเซิร์ฟเวอร์ = เล่นแบบเดิม ไม่ขึ้นหน้าสมัคร
- ของขวัญสมัคร CBT (เพชร 88,888 + แพ็กพรีเมียม) อยู่ที่ `DATA.cbt` ให้ผ่าน `game.claimGift()` ครั้งเดียวต่อเซฟ จบ CBT ให้ตั้งเป็น `null`
- บัญชีใช้ได้ทีละเครื่อง (เครื่องล่าสุด) ส่งเซฟทุก 60 วินาทีและตอนปิดหน้า `shop.player` ต้องไม่ถูกส่งขึ้นเซิร์ฟเวอร์
- เซฟจากภายนอกต้องผ่าน `Core.cleanSave` เสมอ **เพิ่มช่องใน `newSave` ต้องเพิ่มใน `cleanSave` ด้วย** ไม่งั้นค่าหาย
- ดูรายชื่อ กู้เซฟ ลบบัญชี: คำสั่งท้ายไฟล์ `supabase/setup.sql` (เซิร์ฟเวอร์ Node ใช้ `server/members.js`) ก่อนเปิดจริงต้องเพิ่มการยืนยันอีเมล

## ดาวและร่าง
- `h.star` นับ 1-15: เหลือง 1-5, ม่วง 6-10, แดง 11-15 (`Core.starInfo`) กดอัพเองที่แท็บอัพดาว (`starBox` `starShow` ใน `ui.js`)
- อัพดาว: `game.starUp(id, 'dup'|'mat')` ใช้ตัวซ้ำ (`h.dup` ดาวเหลือง 1 ตัว ม่วงและแดงหลายตัว) หรือวัตถุดิบ `s.mats` กับทอง ดาวม่วงใช้หินธาตุ ดาวแดงใช้หินอเวค ราคาอยู่ใน `DATA.starUp` ดรอปอยู่ใน `DATA.dungeon.seal/soul` และ `DATA.dungeons.<id>.mat` สำเร็จเสมอ ไม่รีเซ็ตเลเวล
- **เป้าหมายสมดุล: ช่วงต้นง่าย แต่ดาวแดงดวงแรกต้อง 30 วันขึ้นไปถ้าไม่เติมเงิน** แก้ราคาอัพดาว อัตราดรอป กุญแจ (`matKeyEvery`) หรือรายได้เพชร ต้องรัน `node tests/red.js` ทุกครั้ง
- รูปวัตถุดิบ `mat_<ชื่อ>.png` (หินธาตุ 4 ก้อน + หินอเวค) ตัดจาก `sprites/mats/pixellab_sheet.png` เลือกช่องที่ `PICK` แล้วรัน `py sprites/ui/make_mats.py` ทดสอบ: `node --test tests/star.test.js`
- ร่างม่วง/แดง: `h_<id>_<purple|red>.png` (ช่องเท่าร่างปกติ จำนวนเฟรมอยู่ที่ `<id>_form` ใน `SHEET`) และ `art_<id>_<purple|red>.webp` ทั้ง 4 ตัวเป็นภาพวาดชุดจริงแล้ว ต้นฉบับอยู่ใน `sprites/<id>/<purple|red>/`
- เปลี่ยนภาพใหญ่ของร่าง: `py sprites/forms/new_art.py <id> <purple|red> art/novelai/<id>_<form>.png` ถ้าพื้นหลังมีแสงฟุ้งหรือสะเก็ดไฟ เติม `glow` ต่อท้าย ถ้าหน้าเยื้องจากอีกร่าง ใส่ `<id>_<form>` ใน `FACE`
- สกิลอเวคที่ดาวแดง: ค่า `awake` ในแต่ละสกิล อ่านผ่าน `game.sk(id, kind)`

เมื่อเปลี่ยนท่าของฮีโร่: วางทับ `game/assets/h_<id>.png` แล้วแก้จำนวนเฟรมใน `SHEET` (ร่างม่วง/แดงแยกไฟล์ ไม่ถูกกระทบ ส่วน `make_forms.py` ใช้ย้อมสีเฉพาะฮีโร่ใหม่ที่ยังไม่มีภาพจริง ดู `REAL`)
