-- ล้างเซฟทั้งเซิร์ฟเวอร์ตอนจบ CBT (แผนอยู่ใน ROADMAP.md หัวข้อ 21)  รันหลัง setup.sql arena.sql raid.sql admin.sql code.sql gacha.sql server2.sql ai2.sql pay.sql slip.sql guard.sql
-- รันไฟล์นี้แค่สร้างคำสั่ง ยังไม่ล้างอะไร  **ห้ามเรียก wipe_run กับเซิร์ฟเวอร์จริงโดยไม่ได้รับอนุญาตจากผู้ใช้**  เรียกได้จาก SQL Editor เท่านั้น เว็บเรียกไม่ได้
--   1) ดูก่อน ไม่แก้อะไร:  select indiz.wipe_look(2);          stop ต้องว่าง  (srv: 1 = ทดสอบ, 2 = CBT)
--   2) ล้างจริง:           select indiz.wipe_run(2, 1);         เลขท้าย = เลขรอบใหม่ ต้องมากกว่าตอนนี้ 1 พอดี กดซ้ำจึงไม่ล้างซ้ำ
--   3) ตรวจหลังล้าง:       select indiz.wipe_check(2);          ต้องได้ bad = []
--   ย้อนกลับ:             select indiz.wipe_undo(2);           ทุกคนได้เซฟก่อนล้างคืน ส่วนที่เล่นหลังล้างหาย (เก็บเป็นเซฟสำรอง) ทุกคนต้องเข้าบัญชีใหม่
--   ครบ 90 วันลบสำเนา:     drop schema indiz2_era0 cascade;
-- ทำทั้งหมดในคำสั่งเดียว พลาดกลางทาง = ไม่มีอะไรเปลี่ยน  ขึ้น lock timeout หรือ deadlock ให้รันซ้ำได้
-- ก่อนล้าง: เว็บรุ่นที่ DATA.cbt = null ต้องขึ้นก่อนอย่างน้อย 15 นาที ไม่งั้นทุกคนได้ของขวัญสมัคร CBT ซ้ำ

-- ของขอบคุณตามจำนวนวันที่เล่นจริง (ผู้ใช้กำหนด 2027-01-01): ทุกคนที่มีเซฟ 3,000 เพชร ตั๋ว 10 ใบ  ครบ 7 วันเพิ่มกล่องสุ่ม SSR 1 กล่อง
create or replace function indiz.wipe_gift(days int) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('add', '{"gems": 3000, "ticket": 10}'::jsonb || case when $1 >= 7 then '{"box.ssr": 1}'::jsonb else '{}'::jsonb end) $$;
-- แพ็กที่ไม่คืน (ผู้ใช้กำหนด 2027-01-01: แพ็กเฮลิออส)  ไม่นับว่าซื้อแล้ว รอบใหม่จึงซื้อได้อีก
create or replace function indiz.wipe_keep(item text) returns boolean language sql immutable set search_path = '' as $$ select $1 in ('helios1', 'helios2') $$;
-- รายการที่คืนแพ็ก: จ่ายแล้วและเกมรับไปแล้ว  เงินจริงเท่านั้น ยกเว้นเซิร์ฟเวอร์ที่ร้านอยู่ในโหมดทดสอบ (ไว้ซ้อม)
create or replace function indiz.wipe_orders(srv int) returns setof indiz.pay_orders language sql stable set search_path = '' as $$
  select o.* from indiz.pay_orders o where o.srv = $1 and o.state = 'done' and not indiz.wipe_keep(o.item) and (o.live or coalesce((select b.test from indiz.pay_box b where b.srv = $1), false)) $$;
create or replace function indiz.wipe_era(s text) returns int language plpgsql stable set search_path = '' as $$
declare n int; begin execute format('select %I.era()', s) into n; return n; end $$;

-- ดูว่าจะเกิดอะไรบ้าง ไม่แก้ข้อมูล  stop = เหตุผลที่ยังล้างไม่ได้
create or replace function indiz.wipe_look(srv int) returns jsonb language plpgsql stable set search_path = '' as $$
declare s text := indiz.guard_schema($1); e int := indiz.wipe_era(s); r jsonb; stop jsonb := '[]'; 
begin
  if exists (select 1 from indiz.pay_box b where b.srv = $1 and b.open) then stop := stop || '"ร้านค้ายังเปิดอยู่ ปิดในหน้าแอดมินก่อน"'::jsonb; end if;
  if exists (select 1 from indiz.pay_orders o where o.srv = $1 and o.session = 'slip' and o.state = 'pending') then stop := stop || '"มีสลิปรอตรวจ ตรวจให้หมดก่อน"'::jsonb; end if;
  if to_regnamespace(s || '_era' || e) is not null then stop := stop || to_jsonb('มีสำเนาชื่อ ' || s || '_era' || e || ' อยู่แล้ว'); end if;
  execute format($q$select jsonb_build_object('players', count(*) filter (where not ai and not ban), 'seven', count(*) filter (where not ai and not ban and days >= 7), 'banned', count(*) filter (where not ai and ban), 'ai', count(*) filter (where ai))
    from (select m.days, m.email like '%%@ai.indiz' as ai, m.banned is not null as ban from %I.members m where m.save is not null) x$q$, s) into r;
  return r || jsonb_build_object('srv', $1, 'era', e, 'next', e + 1, 'stop', stop, 'packs', (select coalesce(jsonb_object_agg(q.item, q.n), '{}'::jsonb) from (select o.item, count(*) as n from indiz.wipe_orders($1) o group by o.item) q),
    'not_returned', (select coalesce(jsonb_object_agg(q.item, q.n), '{}'::jsonb) from (select o.item, count(*) as n from indiz.pay_orders o where o.srv = $1 and o.state = 'done' and not o.gone and indiz.wipe_keep(o.item) group by o.item) q),
    'unsent', (select count(*) from indiz.pay_orders o where o.srv = $1 and o.state = 'paid'), 'nobody', (select count(*) from indiz.wipe_orders($1) o where not indiz.wipe_has(s, o.email)));
end $$;
create or replace function indiz.wipe_has(s text, who text) returns boolean language plpgsql stable set search_path = '' as $$
declare b boolean; begin execute format('select exists (select 1 from %I.members m where m.email = $1)', s) into b using who; return b; end $$;

create or replace function indiz.wipe_run(srv int, era int) returns jsonb language plpgsql set search_path = '' as $$
declare s text := indiz.guard_schema($1); c text; look jsonb; t text; n int; gifts int; packs int;
begin
  set local lock_timeout = '20s';
  -- รอคำขอที่ค้างอยู่ให้จบ และกันคำขอใหม่จนล้างเสร็จ  ทุกฟังก์ชันที่เขียนเซฟล็อกแถวใน members ก่อนเสมอ จึงเขียนเซฟเก่าทับหลังล้างไม่ได้ (ai ก่อน members ตามลำดับของ _ai_take)
  execute format('lock table %I.ai in exclusive mode', s); execute format('lock table %I.members in exclusive mode', s); lock table indiz.pay_orders in exclusive mode;
  look := indiz.wipe_look($1);
  if $2 is null or $2 <> indiz.wipe_era(s) + 1 then raise exception 'เลขรอบไม่ถูกต้อง ตอนนี้ % ต้องใส่ %', look->>'era', look->>'next'; end if;
  if look->'stop' <> '[]'::jsonb then raise exception 'ยังล้างไม่ได้: %', look->>'stop'; end if;
  -- 1) สำเนาไว้กู้ (ไม่เก็บ token)  แถวที่ใช้ร่วมกันทุกเซิร์ฟเวอร์เก็บเฉพาะของเซิร์ฟเวอร์นี้
  c := s || '_era' || (look->>'era'); execute format('create schema %I', c); execute format('revoke all on schema %I from public', c);
  foreach t in array array['members', 'backups', 'mail', 'shout', 'arena', 'fights', 'raid', 'raid_hits', 'rolls', 'roll_state', 'codes', 'code_uses', 'ai'] loop
    execute format('create table %1$I.%2$I as select * from %3$I.%2$I', c, t, s); execute format('alter table %I.%I enable row level security', c, t);
  end loop;
  execute format('update %I.members set token = null', c);
  execute format('create table %I.pay_orders as select * from indiz.pay_orders o where o.srv = $1', c) using $1; execute format('alter table %I.pay_orders enable row level security', c);
  execute format('create table %I.guard_ok as select * from indiz.guard_ok g where g.srv = $1', c) using $1; execute format('alter table %I.guard_ok enable row level security', c);
  -- 2) เลขรอบใหม่: ตั้งแต่ตรงนี้เซฟเก่าในเครื่องผู้เล่นใช้ต่อไม่ได้
  execute format('insert into %1$I.conf (k, v) values (''era'', $1) on conflict (k) do update set v = excluded.v', s) using $2;
  -- 3) สมุดการสุ่มไม่ลบ เติมแถวเริ่มใหม่ต่อท้าย  คนที่ยังไม่เคยสุ่มบนเซิร์ฟเวอร์ไม่มีแถว จึงเอาแค่สถานะออก
  execute format($q$insert into %1$I.rolls (email, n, key, kind, arg, st) select r.email, r.seq + 1, gen_random_uuid(), 'new', jsonb_build_object('era', $1), %1$I.roll_of('{}'::jsonb) from %1$I.roll_state r where r.seq > 0$q$, s) using $2;
  execute format($q$update %1$I.roll_state r set seq = r.seq + 1, st = %1$I.roll_of('{}'::jsonb) where r.seq > 0$q$, s); execute format('delete from %I.roll_state r where r.seq = 0', s);
  -- 4) เซฟ จดหมาย อารีน่า บอสโลก ประกาศ  เก็บไว้: บัญชี รหัสเพื่อน รายชื่อเพื่อน การแบน การซ่อน
  execute format('update %I.members set save = null, best = 0, red = 0, days = 0, last_day = null, created = now()', s); -- created = เริ่มนับใหม่ แท็บตรวจเซฟใช้คิดเพดานของที่หาได้
  foreach t in array array['backups', 'mail', 'shout', 'fights', 'arena', 'raid_hits', 'raid'] loop execute format('delete from %I.%I', s, t); end loop;
  delete from indiz.guard_ok g where g.srv = $1;
  execute format('update %I.ai set ran = null', s); -- รอบที่ AI เล่นค้างอยู่ส่งเซฟเก่ากลับมาไม่ได้ (_ai_put) แล้วเริ่มเล่นใหม่เองรอบถัดไป
  -- 5) ปิดโค้ดแจกทุกอัน
  execute format('update %I.codes set off = true where not off', s);
  -- 6) ของขอบคุณทางจดหมาย ไม่หมดอายุ
  execute format($q$insert into %1$I.mail (email, ops, note, by, title, kind) select m.email, indiz.wipe_gift(m.days), $1, $2, 'ขอบคุณที่ร่วมทดสอบ CBT', 'thanks' from %2$I.members m where m.save is not null and m.banned is null and m.email not like '%%@ai.indiz'$q$, s, c)
    using 'ขอบคุณที่ช่วยทดสอบเกมตลอดช่วง CBT ของขวัญนี้สำหรับเริ่มต้นรอบใหม่ ขอให้สนุกนะ', 'wipe:' || $2; get diagnostics gifts = row_count;
  -- 7) คืนแพ็กเดิม: เปลี่ยนรายการกลับเป็นจ่ายแล้วรอรับ เกมส่งของด้วยเลขรายการเดิม จึงได้ครั้งเดียวต่อรายการ
  update indiz.pay_orders o set state = 'paid' where o.id in (select w.id from indiz.wipe_orders($1) w); get diagnostics packs = row_count;
  update indiz.pay_orders o set gone = true where o.srv = $1 and o.state = 'done' and not o.gone and indiz.wipe_keep(o.item);
  execute format('insert into %I.audit (who, act, data) values (''sql'', ''wipe'', $1)', s) using look || jsonb_build_object('gifts', gifts, 'returned', packs, 'copy', c);
  return look || jsonb_build_object('era', $2, 'gifts', gifts, 'returned', packs, 'copy', c);
end $$;

-- ตรวจหลังล้าง เทียบกับสำเนา  รันทันทีหลังล้างหรือหลังมีคนเล่นแล้วก็ได้
create or replace function indiz.wipe_check(srv int) returns jsonb language plpgsql stable set search_path = '' as $$
declare s text := indiz.guard_schema($1); e int := indiz.wipe_era(s); c text := s || '_era' || (e - 1); bad jsonb := '[]'; q record; n bigint;
begin
  if to_regnamespace(c) is null then return jsonb_build_object('bad', jsonb_build_array('ไม่มีสำเนา ' || c)); end if;
  for q in select * from (values
    ('บัญชีหาย', 'select count(*) from @c.members c where not exists (select 1 from @s.members m where m.email = c.email)'),
    ('ยังมีเซฟรอบเก่า', 'select count(*) from @s.members m where m.save is not null and @s.num(m.save->''era'') < @s.era()'),
    ('การแบนหรือรหัสเพื่อนเปลี่ยน', 'select count(*) from @c.members c join @s.members m on m.email = c.email where m.code <> c.code or c.banned is not null and m.banned is null'),
    ('สมุดการสุ่มหาย', 'select count(*) from @c.rolls c where not exists (select 1 from @s.rolls r where r.email = c.email and r.n = c.n and r.key = c.key)'),
    ('เลขสมุดไม่ตรง', 'select count(*) from @s.roll_state r where r.seq <> (select coalesce(max(x.n), 0) from @s.rolls x where x.email = r.email)'),
    ('ไม่มีแถวเริ่มใหม่', 'select count(*) from @c.roll_state c where c.seq > 0 and not exists (select 1 from @s.rolls r where r.email = c.email and r.n = c.seq + 1 and r.kind = ''new'')'),
    ('ของขอบคุณไม่ครบหรือเกิน', 'select count(*) from @c.members c where (select count(*) from @s.mail x where x.email = c.email and x.by = ''wipe:'' || @s.era() and x.ops = indiz.wipe_gift(c.days)) <> case when c.save is not null and c.banned is null and c.email not like ''%@ai.indiz'' then 1 else 0 end'),
    ('โค้ดเก่ายังเปิดอยู่', 'select count(*) from @c.codes c join @s.codes x on x.code = c.code where not x.off'),
    ('รายการซื้อหายหรือยอดเปลี่ยน', 'select count(*) from @c.pay_orders c where not exists (select 1 from indiz.pay_orders o where o.id = c.id and o.email = c.email and o.item = c.item and o.satang = c.satang and o.live = c.live and (c.state not in (''paid'', ''done'') or o.state in (''paid'', ''done'')))')
  ) v(why, sql) loop
    execute replace(replace(q.sql, '@c', quote_ident(c)), '@s', quote_ident(s)) into n; if n > 0 then bad := bad || to_jsonb(q.why || ' ' || n); end if;
  end loop;
  return jsonb_build_object('era', e, 'bad', bad, 'packs_waiting', (select count(*) from indiz.pay_orders o where o.srv = $1 and o.state = 'paid'));
end $$;

-- ย้อนการล้างครั้งล่าสุด  เลขรอบไม่ลดลง แต่ประทับเลขใหม่ให้เซฟเดิมแทน (ลดเลขแล้วเซฟเก่าในเครื่องจะกลับมาได้)
create or replace function indiz.wipe_undo(srv int) returns jsonb language plpgsql set search_path = '' as $$
declare s text := indiz.guard_schema($1); e int := indiz.wipe_era(s); c text := s || '_era' || (e - 1); t text; n int;
begin
  set local lock_timeout = '20s';
  execute format('lock table %I.ai in exclusive mode', s); execute format('lock table %I.members in exclusive mode', s); lock table indiz.pay_orders in exclusive mode;
  if to_regnamespace(c) is null then raise exception 'ไม่มีสำเนา %', c; end if;
  if to_regclass(quote_ident(c) || '.undone') is not null then raise exception 'ย้อนไปแล้ว'; end if;
  execute format('create table %I.undone as select now() as at', c); execute format('alter table %I.undone enable row level security', c);
  -- เซฟที่เล่นหลังล้างเก็บเป็นเซฟสำรอง  แล้วคืนเซฟเดิมที่ประทับเลขรอบและเลขสมุดล่าสุด
  execute format('insert into %1$I.backups (email, save) select m.email, m.save from %1$I.members m join %2$I.members c on c.email = m.email where m.save is not null', s, c);
  execute format($q$insert into %1$I.roll_state (email, seq, st) select c.email, c.seq, c.st from %2$I.roll_state c join %1$I.members m on m.email = c.email on conflict (email) do update set st = excluded.st$q$, s, c);
  -- คนที่ก่อนล้างยังไม่มีแถวในสมุด แต่สุ่มหลังล้าง: ตัวนับต้องมาจากเซฟเดิม ไม่งั้นเซฟที่คืนมีจำนวนสุ่มเกินสมุดแล้วโดนเตะ
  execute format($q$update %1$I.roll_state r set st = %1$I.roll_of(c.save) || jsonb_build_object('have', r.st->'have') from %2$I.members c where c.email = r.email and c.save is not null and not exists (select 1 from %2$I.roll_state x where x.email = r.email)$q$, s, c);
  execute format($q$update %1$I.members m set save = case when c.save is not null then c.save || jsonb_build_object('era', $1, 'roll', coalesce((select r.seq from %1$I.roll_state r where r.email = m.email), 0)) end, best = c.best, red = c.red, days = c.days, last_day = c.last_day, created = c.created, token = null
    from %2$I.members c where c.email = m.email$q$, s, c) using e; get diagnostics n = row_count;
  -- ข้อจำกัด: คนที่ตอนล้างมีผลสุ่มค้างยังไม่เข้าเซฟ ผลครั้งนั้นไม่ตามกลับมา (อยู่ในสมุด ส่งให้เองได้)
  foreach t in array array['shout', 'fights', 'arena', 'raid_hits', 'raid'] loop execute format('delete from %I.%I', s, t); end loop;
  foreach t in array array['raid', 'raid_hits', 'arena'] loop execute format('insert into %1$I.%2$I select c.* from %3$I.%2$I c', s, t, c); end loop;
  execute format('insert into %1$I.fights overriding system value select c.* from %2$I.fights c', s, c);
  execute format('delete from %I.mail x where x.by = $1', s) using 'wipe:' || e; execute format('insert into %1$I.mail overriding system value select c.* from %2$I.mail c', s, c); -- เลขจดหมายต้องเดิม เพราะเซฟจำเลขที่รับแล้ว
  execute format('update %1$I.codes x set off = c.off from %2$I.codes c where c.code = x.code', s, c); execute format('update %I.ai set ran = null', s);
  update indiz.pay_orders o set state = 'done' where o.state = 'paid' and o.id in (select w.id from indiz.wipe_back(c) w(id));
  execute format('update indiz.pay_orders o set gone = false from %I.pay_orders c where c.id = o.id and not c.gone and o.gone', c);
  execute format('insert into indiz.guard_ok select c.* from %I.guard_ok c on conflict on constraint guard_ok_pkey do nothing', c);
  execute format('insert into %I.audit (who, act, data) values (''sql'', ''wipe_undo'', $1)', s) using jsonb_build_object('copy', c, 'members', n);
  return jsonb_build_object('era', e, 'members', n, 'copy', c);
end $$;
create or replace function indiz.wipe_back(c text) returns table (id uuid) language plpgsql stable set search_path = '' as $$
begin return query execute format('select o.id from %I.pay_orders o where o.state = ''done''', c); end $$;

revoke all on function indiz.wipe_gift(int), indiz.wipe_keep(text), indiz.wipe_orders(int), indiz.wipe_era(text), indiz.wipe_look(int), indiz.wipe_has(text, text), indiz.wipe_run(int, int), indiz.wipe_check(int), indiz.wipe_undo(int), indiz.wipe_back(text) from public, anon, authenticated, service_role;
