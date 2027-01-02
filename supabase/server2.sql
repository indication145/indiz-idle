-- เซิร์ฟเวอร์ 2 ของ Indiz Idle  ไฟล์นี้สร้างจาก supabase/make_server2.js ห้ามแก้เอง
-- รัน setup.sql กับ admin.sql ของเซิร์ฟเวอร์ 1 ก่อน แล้ววางไฟล์นี้ใน SQL Editor (รันซ้ำได้)  ข้อมูลอยู่ใน schema indiz2 แยกขาดจาก schema indiz
-- ==================== setup.sql
-- ระบบสมาชิก CBT ของ Indiz Idle บน Supabase (เข้าด้วย Google ผ่าน Supabase Auth)
-- ก่อนใช้: เปิด Google ที่ Authentication > Sign In / Providers และใส่ที่อยู่เกมที่ Authentication > URL Configuration > Redirect URLs
-- วิธีใช้: Supabase > SQL Editor > วางทั้งไฟล์ > Run  (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตารางอยู่ใน schema indiz2 ซึ่งเว็บมองไม่เห็น เว็บเรียกได้แค่ 6 ฟังก์ชัน indiz2_* ด้านล่าง (อารีน่าอยู่ใน arena.sql)
create schema if not exists indiz2;
revoke all on schema indiz2 from public;

create table if not exists indiz2.members (
  email text primary key, token text unique, save jsonb, best int not null default 0,
  created timestamptz not null default now(), seen timestamptz not null default now());
create table if not exists indiz2.backups (
  id bigint generated always as identity primary key,
  email text not null references indiz2.members on delete cascade, save jsonb not null, at timestamptz not null default now());
create index if not exists members_best on indiz2.members (best, seen);
create index if not exists backups_email on indiz2.backups (email, id);
alter table indiz2.backups add column if not exists day date;                           -- เซฟสำรองรายวัน (null = แบบหมุนเวียน 5 ชุด)
create unique index if not exists backups_day on indiz2.backups (email, day);
alter table indiz2.members add column if not exists banned text;                         -- เหตุผลที่ระงับ (null = ปกติ)
alter table indiz2.members add column if not exists hidden boolean not null default false; -- ไม่ขึ้นบนแผนที่และตารางอันดับ
alter table indiz2.members add column if not exists days int not null default 0;         -- เล่นจริงมากี่วัน (นับใน indiz2.daily วันตามเวลาไทย)
alter table indiz2.members add column if not exists last_day date;                      -- วันล่าสุดที่นับ days ไปแล้ว
-- คนที่เล่นก่อนมีตัวนับ: นับจากวันที่สมัคร วันที่เล่นล่าสุด และวันที่มีเซฟสำรองรายวัน (ทำครั้งเดียวต่อคน)
update indiz2.members m set last_day = (m.seen at time zone 'Asia/Bangkok')::date, days = (select count(distinct d) from (select (m.created at time zone 'Asia/Bangkok')::date as d union all select (m.seen at time zone 'Asia/Bangkok')::date union all select b.day from indiz2.backups b where b.email = m.email and b.day is not null) x)
  where m.last_day is null and m.save is not null;
-- จดหมายและการแก้ค่าจากแอดมิน: ส่งไปกับคำตอบของ indiz2_save  การแก้ค่า (kind = fix) เกมทำทันที ที่เหลือรอผู้เล่นกดรับในกล่องจดหมาย ทำแล้วเกมใส่เลข id ลง save.mail  เซฟรอบถัดไปมีเลขนั้น = รับแล้ว (done)
create table if not exists indiz2.mail (
  id bigint generated always as identity primary key, email text not null references indiz2.members on delete cascade,
  ops jsonb not null, note text not null default '', by text not null default '', at timestamptz not null default now(), done timestamptz);
alter table indiz2.mail add column if not exists title text not null default '';
alter table indiz2.mail add column if not exists kind text not null default 'gift'; -- gift thanks sorry info หรือ fix = แก้ค่า
alter table indiz2.mail add column if not exists until timestamptz;                -- หมดเวลารับ (null = ไม่หมด)
create index if not exists mail_email on indiz2.mail (email, id);
alter table indiz2.mail enable row level security;
-- ประกาศ SSR: คนที่สุ่ม 10 ครั้งได้ SSR หลายตัว ส่งให้ผู้เล่นอื่นพร้อมคำตอบของ indiz2_save เก็บ 1 วัน  pulls = จำนวนครั้งที่สุ่มตอนนั้น กันประกาศซ้ำ
create table if not exists indiz2.shout (
  id bigint generated always as identity primary key, email text not null references indiz2.members on delete cascade,
  heroes jsonb not null, pulls bigint not null, at timestamptz not null default now(), unique (email, pulls));
alter table indiz2.shout add column if not exists star int not null default 0;          -- 0 = ประกาศ SSR, 10 = แดง 1, 15 = แดง 6 (เลขดาวแบบ h.star)  แถวดาวใช้ pulls = -star
alter table indiz2.members add column if not exists red int not null default 0;         -- ดาวแดงสูงสุดที่นับไปแล้ว (0, 10, 15) ประกาศได้ขั้นละครั้งต่อบัญชี
alter table indiz2.shout enable row level security;
-- เครื่องที่เคยเข้าด้วย Google (ผู้ใช้ให้ทำ 2027-01-02): สลับกลับมาเล่นได้ด้วยปุ่มเดียวผ่าน indiz2_resume  เก็บเฉพาะแฮชของกุญแจ  at = ใช้ล่าสุด ส่วนเครื่องที่เล่นอยู่ (members.device) ดูจาก members.seen
create table if not exists indiz2.devices (k text primary key, email text not null references indiz2.members on delete cascade, at timestamptz not null default now());
create index if not exists devices_email on indiz2.devices (email, at);
alter table indiz2.devices enable row level security;
alter table indiz2.members add column if not exists device text;
create table if not exists indiz2.hits (k text primary key, n int not null, until timestamptz not null);
-- สวิตช์ของระบบ: roll = กาชาบนเซิร์ฟเวอร์ 0 1 2 (ความหมายอยู่ใน gacha.sql)
create table if not exists indiz2.conf (k text primary key, v int not null);
alter table indiz2.conf enable row level security;
-- ตารางอันดับที่จำไว้ใช้ร่วมกันทุกคน (indiz2.board)  v มีอีเมลอยู่ข้างใน ห้ามส่งออกไปตรงๆ
create table if not exists indiz2.boards (k text primary key, v jsonb not null, at timestamptz not null);
alter table indiz2.boards enable row level security;
-- เลขรอบของเซฟ (conf k = 'era' ไม่มี = 0): ล้างเซฟทั้งเซิร์ฟเวอร์ให้เพิ่มทีละ 1  เซฟที่เลขรอบ (save.era) ต่ำกว่านี้ไม่ถูกเก็บ (410) และไม่ส่งกลับตอนเข้าบัญชี เซฟรอบเก่าที่ค้างในเครื่องหรือแท็บจึงกลับมาไม่ได้  ห้ามลดเลข
create or replace function indiz2.era() returns int language sql stable set search_path = '' as $$ select coalesce((select c.v from indiz2.conf c where c.k = 'era'), 0) $$;
alter table indiz2.members enable row level security;
alter table indiz2.backups enable row level security;
alter table indiz2.hits enable row level security;

-- แจ้งข้อผิดพลาด: รหัส PT4xx กลายเป็นสถานะ HTTP 4xx
create or replace function indiz2.bad(code int, msg text) returns void language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'PT' || code, message = msg; end $$;

-- กันกดรัว: ไม่เกิน top ครั้งต่อ 10 นาที
create or replace function indiz2.limit_hits(key text, top int) returns void language plpgsql set search_path = '' as $$
declare c int;
begin
  delete from indiz2.hits where until < now() - interval '1 hour';
  insert into indiz2.hits as h values (key, 1, now() + interval '10 minutes')
    on conflict (k) do update set n = case when h.until < now() then 1 else h.n + 1 end, until = case when h.until < now() then now() + interval '10 minutes' else h.until end
    returning n into c;
  if c > top then perform indiz2.bad(429, 'ลองบ่อยเกินไป รอสักครู่'); end if;
end $$;

-- เก็บเซฟปัจจุบันเป็นเซฟสำรอง (หมุนเวียนไม่เกิน 5 ชุดต่อคน ไม่แตะเซฟรายวัน)
create or replace function indiz2.backup(who text) returns void language plpgsql set search_path = '' as $$
begin
  insert into indiz2.backups (email, save) select m.email, m.save from indiz2.members m where m.email = who and m.save is not null
    and m.save is distinct from (select b.save from indiz2.backups b where b.email = who order by b.id desc limit 1);
  delete from indiz2.backups where email = who and day is null and id not in (select b.id from indiz2.backups b where b.email = who and b.day is null order by b.id desc limit 5);
end $$;
-- เซฟสำรองรายวัน: ก่อนเซฟแรกของวัน (เวลาไทย) เก็บของเดิมไว้ 1 ชุด เก็บ 7 วันล่าสุดที่มีการเล่น  คนที่รู้อีเมลจึงดันทิ้งในวันเดียวไม่ได้
create or replace function indiz2.daily(who text) returns void language plpgsql set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Bangkok')::date;
begin
  update indiz2.members m set days = m.days + 1, last_day = d where m.email = who and m.last_day is distinct from d; -- จำนวนวันที่เล่นจริง ดูในหน้าแอดมิน
  if exists (select 1 from indiz2.backups b where b.email = who and b.day = d) then return; end if;
  insert into indiz2.backups (email, save, day) select m.email, m.save, d from indiz2.members m where m.email = who and m.save is not null on conflict do nothing;
  delete from indiz2.backups where email = who and day is not null and id not in (select b.id from indiz2.backups b where b.email = who and b.day is not null order by b.day desc limit 7);
end $$;

-- หาบัญชีจาก token (เก็บเฉพาะแฮช มีได้ทีละเครื่อง)
create or replace function indiz2.auth(token text) returns indiz2.members language plpgsql set search_path = '' as $$
declare u indiz2.members;
begin
  select * into u from indiz2.members m where m.token = encode(sha256(convert_to($1, 'UTF8')), 'hex') for no key update; -- no key: ตารางอื่นอ้างถึงบัญชีนี้ได้โดยไม่ต้องรอ กันล็อกชนกัน
  if u.email is null then perform indiz2.bad(401, 'บัญชีนี้ถูกเปิดที่เครื่องอื่น'); end if;
  if u.banned is not null then perform indiz2.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  return u;
end $$;

-- ---------- ฟังก์ชันที่เว็บเรียกได้
-- now = เวลาเซิร์ฟเวอร์ (มิลลิวินาที) เกมใช้แทนนาฬิกาเครื่อง
-- ตู้เรทอัพ (ผู้ใช้ให้ทำ 2027-01-02) ตั้งจากหน้าแอดมิน แท็บตู้ (ฟังก์ชันอยู่ใน admin.sql)  ssr = SSR ที่ออกในตู้ ตัวแรกคือ up  stop ว่าง = ไม่มีวันปิด  ตู้ที่เคยเปิดแล้วห้ามลบ เพราะผู้เล่นมีภารกิจตู้ผูกกับ id
do $$ begin
  if to_regclass('indiz2.banners') is null then
    create table indiz2.banners (id text primary key check (id ~ '^up_[a-z0-9_]{1,40}$'), name text not null, en text not null default '', up text not null, ssr text[] not null, start timestamptz not null, stop timestamptz, at timestamptz not null default now(), check (stop is null or stop >= start));
    insert into indiz2.banners (id, name, en, up, ssr, start) values ('up_artemis', 'เทพีล่าจันทร์', 'Moon Huntress', 'artemis', '{artemis,orion,selene,lycaon,suriyan}', '2026-12-27 23:00+07'), ('up_achilles', 'วีรบุรุษแห่งทรอย', 'Hero of Troy', 'achilles', '{achilles,tharawadi,suriyan,orion,selene}', '2026-12-27 23:01+07');
  end if;
end $$;
alter table indiz2.banners enable row level security;
-- ที่ส่งให้เกม: ตู้ที่เปิดแล้ว (รวมที่ปิดไปแล้ว ไว้รับรางวัลภารกิจที่ค้าง) และตู้ที่จะเปิดใน 1 วัน  ตู้ที่ไกลกว่านั้นไม่ส่ง ผู้เล่นจะได้ไม่รู้ล่วงหน้า
create or replace function indiz2.banner_json(b indiz2.banners) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'name', b.name, 'en', b.en, 'up', b.up, 'ssr', to_jsonb(b.ssr), 'start', floor(extract(epoch from b.start) * 1000), 'stop', floor(extract(epoch from b.stop) * 1000)) $$;
create or replace function indiz2.banner_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(indiz2.banner_json(b) order by b.start, b.id), '[]'::jsonb) from indiz2.banners b where b.start < now() + interval '1 day' $$;
-- ดันเจี้ยนพิเศษ (ผู้ใช้ให้ทำ 2027-01-02) รอบเปิดตั้งจากหน้าแอดมิน แท็บดันพิเศษ  soul = id ใน DATA.souls.list ของ core.js (บอส รางวัล บุกยึดอยู่ในโค้ด)  เปิดได้ทีละดัน เพราะเซฟจำความคืบหน้าได้รอบเดียว
do $$ begin
  if to_regclass('indiz2.souls') is null then
    create table indiz2.souls (id bigint generated always as identity primary key, soul text not null check (soul ~ '^s_[a-z0-9_]{1,30}$'), start timestamptz not null, stop timestamptz not null, at timestamptz not null default now(), check (stop >= start));
    insert into indiz2.souls (soul, start, stop) values ('s_circe', '2026-12-26 23:00+07', '2027-01-15 23:00+07');
  end if;
end $$;
alter table indiz2.souls enable row level security;
-- ที่ส่งให้เกม: รอบที่เปิดแล้ว (รวมที่เพิ่งปิด ไว้ให้ไฟต์ที่ค้างจบได้) และรอบที่จะเปิดใน 1 วัน  ไกลกว่านั้นไม่ส่ง
create or replace function indiz2.soul_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.soul, 'start', floor(extract(epoch from x.start) * 1000), 'stop', floor(extract(epoch from x.stop) * 1000)) order by x.start, x.id), '[]'::jsonb) from indiz2.souls x where x.start < now() + interval '1 day' and x.stop > now() - interval '60 days' and x.stop > x.start $$;
create or replace function public.indiz2_config() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('open', true, 'roll', coalesce((select c.v from indiz2.conf c where c.k = 'roll'), 0), 'era', indiz2.era(), 'banners', indiz2.banner_list(), 'souls', indiz2.soul_list(), 'now', floor(extract(epoch from now()) * 1000)) $$;

-- เลิกใช้การเข้าด้วยอีเมลเปล่า: ลบฟังก์ชันเก่าและให้ทุกคนเข้าใหม่ (ทำครั้งเดียว รันซ้ำไม่หลุดอีก)
do $$ begin if to_regprocedure('public.indiz2_join(text)') is not null then update indiz2.members set token = null; drop function public.indiz2_join(text); end if; end $$;
-- Gmail ไม่สนจุดและส่วนหลัง + จึงหาบัญชีเดิมที่พิมพ์ไม่เหมือนกันให้เจอ
create or replace function indiz2.mailbox(e text) returns text language sql immutable set search_path = '' as $$
  select case when split_part(e, '@', 2) in ('gmail.com', 'googlemail.com') then replace(split_part(split_part(e, '@', 1), '+', 1), '.', '') || '@gmail.com' else e end $$;
-- เครื่องที่ไม่ได้เล่นเกินกี่วันถูกลืมเอง (conf k = 'keep' ไม่มี = 7 วัน ผู้ใช้กำหนด 2027-01-02)
create or replace function indiz2.keep_days() returns interval language sql stable set search_path = '' as $$ select make_interval(days => coalesce((select c.v from indiz2.conf c where c.k = 'keep'), 7)) $$;
-- เปิดบัญชี who ที่เครื่อง dev (แฮชของกุญแจเครื่อง): ออก token ใหม่ เครื่องเดิมหลุด  จำได้ไม่เกิน 8 เครื่องต่อบัญชี
create or replace function indiz2.enter(who text, dev text) returns jsonb language plpgsql set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); u indiz2.members;
begin
  select * into u from indiz2.members m where m.email = who for no key update;
  if u.banned is not null then perform indiz2.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  perform indiz2.backup(who);
  update indiz2.devices d set at = greatest(d.at, u.seen) where d.k = u.device and d.email = who; -- เครื่องที่กำลังจะหลุด: นับวันจากที่เล่นล่าสุด
  insert into indiz2.devices (k, email) values (dev, who) on conflict (k) do update set at = now();
  delete from indiz2.devices d where d.email = who and (d.at < now() - indiz2.keep_days() or d.k not in (select x.k from indiz2.devices x where x.email = who order by x.at desc, x.k = dev desc limit 8));
  update indiz2.members m set token = encode(sha256(convert_to(t, 'UTF8')), 'hex'), device = dev, seen = now() where m.email = who returning * into u;
  return jsonb_build_object('email', who, 'token', t, 'save', case when indiz2.num(u.save->'era') >= indiz2.era() then u.save end, 'era', indiz2.era(), 'now', floor(extract(epoch from now()) * 1000));
end $$;
-- เรียกด้วยสิทธิ์ที่เพิ่งเข้าจาก Google: เชื่อเฉพาะอีเมลที่ Google ยืนยันแล้ว ไม่รับอีเมลจากเกม
create or replace function public.indiz2_login() returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text; old text; d text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); u indiz2.members; fresh boolean;
begin
  select lower(btrim(i.identity_data->>'email')) into who from auth.identities i where i.user_id = auth.uid() and i.provider = 'google' and i.identity_data->>'email_verified' = 'true' order by i.last_sign_in_at desc nulls last limit 1;
  if who is null or who = '' then perform indiz2.bad(403, 'ต้องเข้าด้วยบัญชี Google'); end if;
  if not exists (select 1 from indiz2.members m where m.email = who) then
    select m.email into old from indiz2.members m where indiz2.mailbox(m.email) = indiz2.mailbox(who) order by m.best desc, m.created limit 1; who := coalesce(old, who);
  end if;
  perform indiz2.limit_hits('mail:' || who, 20);
  select * into u from indiz2.members m where m.email = who; if u.banned is not null then perform indiz2.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  insert into indiz2.members (email) values (who) on conflict do nothing; fresh := found;
  return indiz2.enter(who, encode(sha256(convert_to(d, 'UTF8')), 'hex')) || jsonb_build_object('isNew', fresh, 'dev', d); -- dev = กุญแจของเครื่องนี้ เกมเก็บไว้ในเบราว์เซอร์
end $$;
-- กลับมาเล่นที่เครื่องที่เคยเข้าแล้ว ไม่ต้องผ่าน Google  กุญแจใช้ไม่ได้ (ออกจากบัญชี ไม่ได้เล่นนาน หรือถูกลืม) = 401
create or replace function public.indiz2_resume(dev text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce($1, ''), 'UTF8')), 'hex'); who text;
begin
  select d.email into who from indiz2.devices d join indiz2.members m on m.email = d.email
    where d.k = h and greatest(d.at, case when m.device = h then m.seen end) >= now() - indiz2.keep_days();
  if who is null then perform indiz2.bad(401, 'เครื่องนี้ต้องเข้าด้วย Google อีกครั้ง'); end if;
  perform indiz2.limit_hits('back:' || who, 40);
  return indiz2.enter(who, h) || '{"isNew": false}'::jsonb;
end $$;
-- ลืมเครื่อง: others = false ลืมเครื่องนี้ (ตอนออกจากบัญชี), true ลืมเครื่องอื่นทั้งหมดของบัญชี
create or replace function public.indiz2_forget(dev text, others boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce($1, ''), 'UTF8')), 'hex'); who text; n int := 0;
begin
  select d.email into who from indiz2.devices d where d.k = h;
  if who is not null then delete from indiz2.devices d where d.email = who and (d.k = h) is distinct from coalesce($2, false); get diagnostics n = row_count; end if;
  return jsonb_build_object('ok', who is not null, 'n', n);
end $$;

-- ประกาศฮีโร่ตัวแรกของบัญชีที่ถึงแดง 1 (h.star 10) และแดง 6 (15): เทียบเซฟเก่ากับเซฟใหม่ ข้ามไปแดง 6 เลยประกาศแค่แดง 6
-- เซฟเดิมถึงขั้นนั้นอยู่แล้ว หรือยังไม่เคยมีเซฟ = นับไว้เงียบๆ (คนที่ทำได้ก่อนมีระบบนี้)  คืน id ประกาศ หรือ null
create or replace function indiz2.red_star(u indiz2.members, s jsonb) returns bigint language plpgsql set search_path = '' as $$
declare h text; top int; old bigint; n bigint;
begin
  select e.key, case when indiz2.num(e.value->'star') >= 15 then 15 else 10 end into h, top from jsonb_each(s->'heroes') e
    where e.key ~ '^[a-z]{2,20}$' and indiz2.num(e.value->'star') >= 10 order by indiz2.num(e.value->'star') desc, indiz2.num(e.value->'lv') desc, e.key limit 1;
  if h is null or top <= u.red then return null; end if;
  update indiz2.members m set red = top where m.email = u.email;
  select coalesce(max(indiz2.num(e.value->'star')), 0) into old from jsonb_each(case when jsonb_typeof(u.save->'heroes') = 'object' then u.save->'heroes' else '{}'::jsonb end) e;
  if u.save is null or old >= top then return null; end if;
  delete from indiz2.shout x where x.at < now() - interval '1 day';
  insert into indiz2.shout (email, heroes, pulls, star) values (u.email, jsonb_build_array(h), -top, top) on conflict do nothing returning id into n;
  return n;
end $$;

-- ตรวจแค่โครงสร้างกับขนาด  ค่าข้างในเกมล้างด้วย Core.cleanSave ก่อนใช้เสมอ
create or replace function public.indiz2_save(token text, save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); s jsonb := $2; b int; mine bigint; lv int := coalesce((select c.v from indiz2.conf c where c.k = 'roll'), 0);
begin
  perform indiz2.limit_hits('save:' || u.email, 200);
  if jsonb_typeof(s) is distinct from 'object' or s->>'v' is distinct from '1' or jsonb_typeof(s->'heroes') is distinct from 'object' or s->'heroes' = '{}'::jsonb
    or coalesce(s->>'best', '') !~ '^[1-9][0-9]{0,5}$' then perform indiz2.bad(400, 'เซฟไม่ถูกต้อง'); end if;
  if length(s::text) > 300000 then perform indiz2.bad(413, 'ข้อมูลใหญ่เกินไป'); end if;
  if indiz2.num(s->'era') < indiz2.era() then perform indiz2.bad(410, 'เซฟนี้เป็นของรอบก่อน ใช้ต่อไม่ได้'); end if;
  b := (s->>'best')::int;
  if lv > 0 then execute 'select indiz2.roll_check($1, $2)' using u.email, s; end if; -- เซฟที่ขาดผลสุ่มหรือสุ่มเกินสมุด ไม่เก็บ
  s := jsonb_set(s, '{shop}', case when jsonb_typeof(s->'shop') = 'object' then s->'shop' else '{}'::jsonb end || '{"player": ""}'::jsonb); -- รหัสรับของต้องไม่ถูกเก็บ
  perform indiz2.daily(u.email);
  if b < u.best then perform indiz2.backup(u.email); end if; -- เริ่มใหม่หรือใช้เซฟที่ด้อยกว่า: เก็บของเดิมไว้ก่อน
  mine := indiz2.red_star(u, s); -- ประกาศดาวแดงของตัวเองที่เพิ่งได้ ส่งกลับให้เจ้าตัวเห็นครั้งนี้ครั้งเดียว (me)
  update indiz2.members m set save = s, best = b, seen = now() where m.email = u.email;
  if jsonb_typeof(s->'mail') = 'array' then update indiz2.mail x set done = now() where x.email = u.email and x.done is null and s->'mail' @> to_jsonb(x.id); end if;
  return jsonb_build_object('ok', true, 'roll', lv, 'era', indiz2.era(), 'now', floor(extract(epoch from now()) * 1000), 'mail', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'ops', q.ops, 'note', q.note, 'title', q.title, 'kind', q.kind, 'at', q.at, 'until', q.until) order by q.id), '[]'::jsonb)
    from (select * from indiz2.mail x where x.email = u.email and x.done is null and (x.until is null or x.until > now()) order by (x.kind = 'fix' or x.ops ? 'set') desc, x.id limit 50) q),
    'shout', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'heroes', q.heroes, 'star', q.star, 'me', q.me) order by q.id), '[]'::jsonb)
    from (select x.id, x.heroes, x.star, x.email = u.email as me, left(coalesce(m.save->>'name', ''), 16) as name from indiz2.shout x join indiz2.members m on m.email = x.email
      where (x.email <> u.email and not m.hidden or x.id = mine) and x.at > now() - interval '10 minutes' and m.banned is null order by x.id desc limit 5) q));
end $$;

create or replace function public.indiz2_leave(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1);
begin update indiz2.members m set token = null, seen = now() where m.email = u.email; return '{"ok": true}'::jsonb; end $$;

-- ผู้เล่นบนแผนที่: page = บท (นับจาก 0) ได้ไม่เกิน 10 คนต่อด่าน คนที่เล่นล่าสุดก่อน  page = null ได้ 50 อันดับที่ไปไกลสุด
-- ส่งออกเฉพาะชื่อ รูป ดาวของรูป จำนวนมอนสเตอร์ที่กำจัด (คิดเลเวล) และด่าน  ห้ามส่งอีเมลหรือช่องอื่นในเซฟ
create or replace function indiz2.num(j jsonb) returns bigint language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'number' then floor(least(greatest(j::numeric, 0), 1e12))::bigint else 0 end $$;
-- รูนที่ฮีโร่ who ใส่อยู่ ให้ผู้เล่นคนอื่นส่องได้: [[ช่อง 0-5, ชุด, ดาว, เลขบวก], ...]  ห้ามส่งออปชัน (sub) และแถว 4 (x) (ผู้ใช้กำหนด 2026-12-31)
create or replace function indiz2.rune_look(l jsonb, who text) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(q.at, q.s, q.star, q.lv) order by q.at), '[]'::jsonb) from (select distinct on (indiz2.num(v->'at')) indiz2.num(v->'at') as at, left(coalesce(v->>'set', ''), 20) as s, indiz2.num(v->'star') as star, indiz2.num(v->'lv') as lv
    from jsonb_array_elements(case when jsonb_typeof(l) = 'array' then l else '[]'::jsonb end) v where v->>'by' = who and indiz2.num(v->'at') < 6 order by 1) q $$;
-- ทีมลงด่านจากเซฟ (teams ช่อง teamNo) ส่งเฉพาะ id ดาว เลเวล และรูนแบบไม่มีออปชัน
create or replace function indiz2.stage_team(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with l as (select s->'teams'->least(indiz2.num(s->'teamNo'), 9)::int as a),
  t as (select e.k, min(e.i) as i from l, jsonb_array_elements_text(case when jsonb_typeof(l.a) = 'array' and l.a <> '[]'::jsonb then l.a when jsonb_typeof(s->'team') = 'array' then s->'team' else '[]'::jsonb end) with ordinality as e(k, i)
    where jsonb_typeof(s->'heroes'->e.k) = 'object' group by e.k order by 2 limit 4),
  w as materialized (select jsonb_agg(v) as a from jsonb_array_elements(case when jsonb_typeof(s->'runes'->'list') = 'array' then s->'runes'->'list' else '[]'::jsonb end) v where v->>'by' in (select t.k from t))
  select coalesce(jsonb_agg(jsonb_build_object('id', t.k, 'star', indiz2.num(s->'heroes'->t.k->'star'), 'lv', indiz2.num(s->'heroes'->t.k->'lv'), 'runes', indiz2.rune_look(w.a, t.k)) order by t.i), '[]'::jsonb) from t cross join w $$;
-- กรอบรูปโปรไฟล์ที่ใส่อยู่ ('' | 'vip' | 'plus' | กรอบอีเวนต์ใน DATA.frames ที่มีในเซฟ) ตรงกับ game.frame() ใน core.js  บอกแค่ชื่อกรอบ ห้ามส่งวันหมดอายุพรีเมียม
create or replace function indiz2.face_frame(s jsonb) returns text language sql stable set search_path = '' as $$
  with t as (select coalesce(s->>'frame', 'plus') as k, extract(epoch from now()) * 1000 as ms), p as (select t.k,
      case when jsonb_typeof(s->'shop'->'until') = 'number' then (s->'shop'->>'until')::numeric > t.ms else false end as vip,
      case when jsonb_typeof(s->'shop'->'plus') = 'number' then (s->'shop'->>'plus')::numeric > t.ms else false end as plus from t)
  select case when p.k = 'ny2027' and s->'frames' ? p.k then p.k when p.k = '' or not p.vip then '' when p.k = 'plus' and p.plus then 'plus' else 'vip' end from p $$;
-- ตารางอันดับแบบจำไว้ใช้ร่วมกัน (ผู้ใช้ให้ทำ 2027-01-02 เดิมสร้างใหม่ทุกครั้งที่มีคนเปิดหน้า ราว 200 ms คนมาพร้อมกันหลังรีเซ็ตแล้วล่ม)
-- key = ชื่อตาราง, q = คำสั่งที่คืน jsonb รายการพร้อมช่อง email (ห้ามใส่ข้อความจากผู้เล่นใน q), mine = ค่าล่าสุดของคนที่ขอดู, o1 o2 = ช่องที่ใช้เรียงมากไปน้อย
-- เก่าเกิน 20 วินาที (conf k = 'top' ปรับได้ 0 = ไม่จำ) คนแรกที่มาสร้างใหม่คนเดียว คนอื่นใช้ของเดิมไปก่อน เก่าเกิน 3 เท่า = รอของใหม่  แถวของตัวเองเป็นค่าล่าสุดเสมอ
create or replace function indiz2.board(key text, q text, who text, mine jsonb, o1 text, o2 text) returns jsonb language plpgsql set search_path = '' as $$
declare c indiz2.boards; r jsonb; ttl interval := make_interval(secs => coalesce((select x.v from indiz2.conf x where x.k = 'top'), 20)); gate bigint := hashtextextended('indiz2.board:' || $1, 0); mybuild boolean := true;
begin
  select * into c from indiz2.boards b where b.k = $1;
  if c.at > clock_timestamp() - ttl then r := c.v;
  else
    if ttl > interval '0' then
      if c.at > clock_timestamp() - ttl * 3 then mybuild := pg_try_advisory_xact_lock(gate); else perform pg_advisory_xact_lock(gate); end if;
      if mybuild then select * into c from indiz2.boards b where b.k = $1; mybuild := coalesce(c.at <= clock_timestamp() - ttl, true); end if; -- คนก่อนหน้าอาจเพิ่งสร้างเสร็จ
    end if;
    if mybuild then
      execute $2 into r;
      if ttl > interval '0' then
        insert into indiz2.boards as b values ($1, r, clock_timestamp()) on conflict (k) do update set v = excluded.v, at = excluded.at;
        delete from indiz2.boards b where b.at < now() - interval '1 day';
      end if;
    else r := c.v; end if;
  end if;
  return (select coalesce(jsonb_agg(x.e order by x.e->$5 desc, x.e->$6 desc, x.i), '[]'::jsonb) from (
    select t.i, t.e - 'email' || jsonb_build_object('me', t.e->>'email' = $3) || case when t.e->>'email' = $3 then coalesce($4, '{}'::jsonb) else '{}'::jsonb end as e from jsonb_array_elements(r) with ordinality as t(e, i)) x);
end $$;
-- ซ่อน ระงับ หรือลบบัญชีแล้ว ต้องหายจากตารางทันที
create or replace function indiz2.board_drop() returns trigger language plpgsql set search_path = '' as $$ begin delete from indiz2.boards b where b.k is not null; return null; end $$; -- ต้องมี where (Supabase ไม่ให้ลบทั้งตารางเปล่าๆ)
drop trigger if exists board_drop on indiz2.members;
create trigger board_drop after delete or update of hidden, banned on indiz2.members for each statement execute function indiz2.board_drop();

-- 50 คนที่ไปไกลสุด (มีช่อง email ใช้ผ่าน indiz2.board เท่านั้น)
create or replace function indiz2.stage_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', b.email, 'name', left(coalesce(b.s->>'name', ''), 16), 'icon', b.icon, 'frame', indiz2.face_frame(b.s), 'star', indiz2.num(b.s->'heroes'->b.icon->'star'),
    'kills', indiz2.num(b.s->'kills'), 'best', b.best, 'n', b.n, 'team', indiz2.stage_team(b.s)) order by b.best desc, b.seen desc), '[]'::jsonb) from (
    select a.*, m.save as s, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from (
      select m.email, m.best, m.seen, count(*) over (partition by m.best) as n from indiz2.members m where m.best between 1 and 999999 and m.save is not null and m.banned is null and not m.hidden order by m.best desc, m.seen desc limit 50
    ) a join indiz2.members m on m.email = a.email) b $$;
create or replace function public.indiz2_map(token text, page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); lo int; hi int; r jsonb;
begin
  perform indiz2.limit_hits('map:' || u.email, 200);
  if $2 is null then return jsonb_build_object('list', indiz2.board('stage', 'select indiz2.stage_list()', u.email, jsonb_build_object('best', u.best), 'best', 'none')); end if;
  lo := least(greatest($2, 0), 99999) * 10 + 1; hi := lo + 9;
  with a as (
    select m.email, m.best, m.seen, count(*) over (partition by m.best) as n, row_number() over (partition by m.best order by m.seen desc) as k
      from indiz2.members m where m.best between lo and hi and m.save is not null and m.banned is null and not m.hidden
  ), b as (
    select a.*, m.save as s, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from a join indiz2.members m on m.email = a.email
      where a.k <= 10 order by a.best desc, a.seen desc limit 100
  )
  select coalesce(jsonb_agg(jsonb_build_object('name', left(coalesce(b.s->>'name', ''), 16), 'icon', b.icon, 'frame', indiz2.face_frame(b.s), 'star', indiz2.num(b.s->'heroes'->b.icon->'star'),
    'kills', indiz2.num(b.s->'kills'), 'best', b.best, 'n', b.n, 'me', b.email = u.email, 'team', indiz2.stage_team(b.s)) order by b.best desc, b.seen desc), '[]'::jsonb) into r from b;
  return jsonb_build_object('list', r);
end $$;

-- แจ้งว่าเพิ่งสุ่ม 10 ครั้งได้ SSR หลายตัว: heroes = id ฮีโร่ที่ได้ ต้องมีในเซฟที่ส่งขึ้นมาแล้ว  ครั้งละ 1 ประกาศต่อจำนวนครั้งที่สุ่ม
-- เซิร์ฟเวอร์ไม่รู้ระดับของฮีโร่ เกมฝั่งคนรับจึงกรองเฉพาะ SSR เองอีกที
create or replace function public.indiz2_shout(token text, heroes jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); h jsonb := $2; p bigint := indiz2.num(u.save->'pulls');
begin
  perform indiz2.limit_hits('shout:' || u.email, 20);
  if jsonb_typeof(h) is distinct from 'array' then perform indiz2.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  if jsonb_array_length(h) not between 2 and 10 or p < 10
    or exists (select 1 from jsonb_array_elements(h) e where jsonb_typeof(e) <> 'string' or jsonb_typeof(u.save->'heroes'->(e#>>'{}')) is distinct from 'object') then perform indiz2.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  if u.hidden then return '{"ok": false}'::jsonb; end if;
  delete from indiz2.shout x where x.at < now() - interval '1 day';
  insert into indiz2.shout (email, heroes, pulls) values (u.email, h, p) on conflict do nothing;
  return jsonb_build_object('ok', found);
end $$;

revoke all on function public.indiz2_shout(text, jsonb), public.indiz2_config(), public.indiz2_login(), public.indiz2_save(text, jsonb), public.indiz2_leave(text), public.indiz2_map(text, int), public.indiz2_resume(text), public.indiz2_forget(text, boolean) from public, anon, authenticated;
grant execute on function public.indiz2_login() to authenticated;
grant execute on function public.indiz2_shout(text, jsonb), public.indiz2_config(), public.indiz2_save(text, jsonb), public.indiz2_leave(text), public.indiz2_map(text, int), public.indiz2_resume(text), public.indiz2_forget(text, boolean) to anon;

-- ---------- สำหรับทีมงาน (รันใน SQL Editor เท่านั้น)
--   select * from indiz2.list;                       รายชื่อสมาชิก
--   select * from indiz2.saves('อีเมล');             ดูเซฟสำรอง
--   select indiz2.restore('อีเมล', เลขเซฟ);          กู้เซฟ (ผู้เล่นต้องเข้าบัญชีใหม่)
--   select indiz2.remove('อีเมล');                   ลบบัญชีและเซฟทั้งหมด
create or replace view indiz2.list as select email, best as "ด่าน", created as "สมัคร", seen as "เข้าล่าสุด" from indiz2.members order by created;
create or replace function indiz2.saves(who text) returns table (id bigint, at timestamptz, best text) language sql set search_path = '' as $$
  select b.id, b.at, b.save->>'best' from indiz2.backups b where b.email = lower(btrim(who)) order by b.id $$;
create or replace function indiz2.restore(who text, n bigint) returns text language plpgsql set search_path = '' as $$
declare w text := lower(btrim(who)); s jsonb; k int; t timestamptz;
begin
  select b.save, b.at into s, t from indiz2.backups b where b.email = w and b.id = n; if s is null then return 'ไม่พบเซฟสำรอง'; end if;
  if indiz2.num(s->'era') < indiz2.era() then return 'เซฟสำรองนี้เป็นของรอบก่อนล้างเซฟ กู้ไม่ได้'; end if;
  -- เซฟก่อนกดเริ่มเกมใหม่: ข้ามแถว new ในสมุดการสุ่ม (gacha.sql) ไม่งั้นเกมจะเริ่มใหม่ทับเซฟที่เพิ่งกู้  ตัวนับเริ่มตามสมุด
  if to_regclass('indiz2.rolls') is not null then
    execute 'select max(x.n) from indiz2.rolls x where x.email = $1 and x.kind = ''new''' into k using w;
    if k > indiz2.num(s->'roll') then s := s || jsonb_build_object('roll', k, 'pulls', 0, 'pity', 0, 'ssr', 0, 'mile', '{}'::jsonb); end if;
  end if;
  -- จดหมายที่รับและแพ็กที่ซื้อหลังเซฟชุดนี้ กลับมาให้รับใหม่ (หมดอายุแล้วได้เวลาเพิ่ม 7 วัน)  ดูเวลาคู่กับเลขในเซฟ เพราะเซฟจำเลขจดหมายแค่ 200 ล่าสุด
  update indiz2.mail x set done = null, until = case when x.until is not null then greatest(x.until, now() + interval '7 days') end
    where x.email = w and x.done >= t and not coalesce(s->'mail' @> to_jsonb(x.id), false);
  if to_regprocedure('indiz2.pay_again(text,jsonb)') is not null then execute 'select indiz2.pay_again($1, $2)' using w, s; end if; -- สร้างใน pay.sql
  perform indiz2.backup(w); update indiz2.members set save = s, best = (s->>'best')::int, token = null where email = w; return 'กู้แล้ว';
end $$;
create or replace function indiz2.remove(who text) returns text language plpgsql set search_path = '' as $$
begin delete from indiz2.members where email = lower(btrim(who)); if found then return 'ลบแล้ว'; end if; return 'ไม่พบอีเมลนี้'; end $$;
revoke all on all functions in schema indiz2 from public;
notify pgrst, 'reload schema';

-- ==================== arena.sql
-- อารีน่าของ Indiz Idle บน Supabase: คู่ต่อสู้ คะแนน อันดับรายสัปดาห์ และจำกัดจำนวนครั้งที่สู้
-- วิธีใช้: รัน setup.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตัวเลขต้องตรงกับ DATA.arena ใน game/core.js: ตั้งต้น 900 ต่ำสุด 800 สะสมสิทธิ์ได้ 10 ครั้ง คืนชั่วโมงละ 1 (cap กับ every) เปิดเมื่อผ่านด่าน 10
-- ผลแพ้ชนะคิดที่ Edge Function `arena` (supabase/functions/arena/) เครื่องผู้เล่นเรียก indiz2_arena_open/fight/end เองไม่ได้ มีสิทธิ์เฉพาะ service_role
-- ยังปลอมได้ผ่านเซฟ (ดาวกับรูนมาจากเครื่องผู้เล่น) จึงยังห้ามผูกรางวัลใหญ่กับอันดับ
create table if not exists indiz2.arena (
  email text primary key references indiz2.members on delete cascade, id uuid not null unique default gen_random_uuid(), -- id = รหัสที่ส่งให้ผู้เล่นอื่นแทนอีเมล
  week date not null, pts int not null default 900, win int not null default 0, lose int not null default 0, day date not null, n int not null default 0,
  match uuid, seed int, foe text, foe_pts int); -- match = ครั้งที่กดสู้แล้วแต่ยังไม่ส่งผล
alter table indiz2.arena add column if not exists n_at timestamptz not null default now(); -- n = สิทธิ์ที่ใช้ไปและยังไม่คืน, n_at = เวลาที่เริ่มนับคืนครั้งถัดไป
alter table indiz2.arena add column if not exists bots jsonb, add column if not exists bot int, add column if not exists last jsonb, add column if not exists seen uuid[]; -- seen = คู่ชุดล่าสุดที่เสนอไป, bots = คู่ซ้อมที่เสนอไว้ [[seed, คะแนน], ...], bot = seed ของคู่ซ้อมที่กำลังสู้, last = ผลครั้งล่าสุด (ส่งซ้ำแล้วได้ผลเดิม)
create table if not exists indiz2.fights (
  id bigint generated always as identity primary key, email text not null references indiz2.members on delete cascade, foe text not null references indiz2.members on delete cascade,
  day date not null, win boolean not null, delta int not null, foe_delta int not null, at timestamptz not null default now());
create index if not exists arena_week on indiz2.arena (week, pts desc);
create index if not exists fights_email on indiz2.fights (email, day);
create index if not exists fights_foe on indiz2.fights (foe, id);
alter table indiz2.arena enable row level security;
alter table indiz2.fights enable row level security;

-- วันและวันจันทร์ของสัปดาห์ตามเวลาไทย ขึ้นวันใหม่ตอน 23:00 (บวก 1 ชั่วโมง ต้องตรงกับ DATA.resetHour ใน core.js)
create or replace function indiz2.arena_now(out d date, out w date) language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Bangkok' + interval '1 hour')::date, date_trunc('week', now() at time zone 'Asia/Bangkok' + interval '1 hour')::date $$;
-- คะแนนของสัปดาห์นี้ (แถวของสัปดาห์เก่า = ขยับกลับเข้าหา 900 ครึ่งทาง)
create or replace function indiz2.arena_pts(a indiz2.arena, w date) returns int language sql immutable set search_path = '' as $$
  select case when a.week = w then a.pts else floor((a.pts + 900) / 2.0)::int end $$;
-- แถวของผู้เล่นที่ปรับวันและสัปดาห์แล้ว (ล็อกแถวไว้)
create or replace function indiz2.arena_row(who text) returns indiz2.arena language plpgsql set search_path = '' as $$
declare a indiz2.arena; t record;
begin
  select * into t from indiz2.arena_now();
  insert into indiz2.arena (email, week, day) values (who, t.w, t.d) on conflict (email) do nothing;
  update indiz2.arena x set pts = indiz2.arena_pts(x, t.w), win = case when x.week = t.w then x.win else 0 end, lose = case when x.week = t.w then x.lose else 0 end, week = t.w,
    n = greatest(0, x.n - floor(extract(epoch from now() - x.n_at) / 3600)::int), day = t.d,
    n_at = case when x.n <= floor(extract(epoch from now() - x.n_at) / 3600) then now() else x.n_at + floor(extract(epoch from now() - x.n_at) / 3600) * interval '1 hour' end where x.email = who returning * into a;
  return a;
end $$;
-- ทีมตั้งรับจากเซฟ: เฉพาะชื่อ รูป ดาว และรูนที่ทีมใส่อยู่  ห้ามส่งอีเมลหรือช่องอื่นในเซฟ
create or replace function indiz2.arena_team(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with t as (select e.k, min(e.i) as i from jsonb_array_elements_text(case when jsonb_typeof(s->'arena'->'def') = 'array' and s->'arena'->'def' <> '[]'::jsonb then s->'arena'->'def'
      when jsonb_typeof(s->'team') = 'array' then s->'team' else '[]'::jsonb end) with ordinality as e(k, i) where jsonb_typeof(s->'heroes'->e.k) = 'object' group by e.k order by 2 limit 4)
  select jsonb_build_object('name', left(coalesce(s->>'name', ''), 16), 'icon', left(coalesce(s->>'icon', ''), 20), 'team', (select coalesce(jsonb_agg(t.k order by t.i), '[]'::jsonb) from t),
    'heroes', (select coalesce(jsonb_object_agg(t.k, jsonb_build_object('star', indiz2.num(s->'heroes'->t.k->'star'))), '{}'::jsonb) from t),
    'runes', (select coalesce(jsonb_agg(r.v), '[]'::jsonb) from (select v from jsonb_array_elements(case when jsonb_typeof(s->'runes'->'list') = 'array' then s->'runes'->'list' else '[]'::jsonb end) v
      where v->>'by' in (select t.k from t) limit 24) r)) $$;

-- ทีมเดิมแต่รูนย่อ (ผู้ใช้ให้ลดข้อมูลหน้าอารีน่า 2027-01-02) ใช้คิดเลขพลังบนการ์ดเท่านั้น ตอนสู้ indiz2_arena_open ส่งรูนเต็มให้
-- รูน 1 เม็ด = [ลำดับคนใส่ใน team, ช่อง, ชุด, ดาว, เลขบวก, g, [ออปชัน, ค่า, ทอย, ...], แถว 4 (มีเฉพาะบางเม็ด)]  แกะด้วย thick() ใน game/arena.js แก้ที่หนึ่งต้องแก้อีกที่
create or replace function indiz2.arena_thin(t jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select t || jsonb_build_object('runes', (select coalesce(jsonb_agg(jsonb_build_array(w.i - 1, indiz2.num(v->'at'), v->'set', indiz2.num(v->'star'), indiz2.num(v->'lv'), indiz2.num(v->'g'),
      (select coalesce(jsonb_agg(y.e order by q.i, y.j), '[]'::jsonb) from jsonb_array_elements(case when jsonb_typeof(v->'sub') = 'array' then v->'sub' else '[]'::jsonb end) with ordinality as q(e, i),
        lateral (values (1, q.e->0), (2, case when jsonb_typeof(q.e->1) = 'number' then to_jsonb(round((q.e->>1)::numeric, 5)) else '0'::jsonb end), (3, to_jsonb(indiz2.num(q.e->2)))) as y(j, e) where q.i <= 3))
      || case when jsonb_typeof(v->'x') = 'array' then jsonb_build_array(v->'x') else '[]'::jsonb end order by r.i), '[]'::jsonb)
    from jsonb_array_elements(t->'runes') with ordinality as r(v, i) join jsonb_array_elements_text(t->'team') with ordinality as w(k, i) on w.k = v->>'by')) $$;

-- อันดับอารีน่าของสัปดาห์ w 50 คนแรก (who = คนที่ขอดู) ส่งทีมเฉพาะ id ดาว และรูนแบบไม่มีออปชัน (indiz2.rune_look ใน setup.sql)
-- arena_list มีช่อง email ใช้ผ่าน arena_top เท่านั้น ซึ่งจำไว้ใช้ร่วมกัน (indiz2.board ใน setup.sql)
create or replace function indiz2.arena_list(w date) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.save->>'name', ''), 16), 'icon', q.icon, 'frame', indiz2.face_frame(q.save), 'star', indiz2.num(q.save->'heroes'->q.icon->'star'), 'pts', q.pts, 'win', q.win, 'lose', q.lose,
    'team', (select coalesce(jsonb_agg(jsonb_build_object('id', e.k, 'star', q.t->'heroes'->e.k->'star', 'runes', indiz2.rune_look(q.t->'runes', e.k)) order by e.i), '[]'::jsonb) from jsonb_array_elements_text(q.t->'team') with ordinality as e(k, i))) order by q.pts desc, q.win desc, q.email), '[]'::jsonb) from (
    select x.*, m.save, indiz2.arena_team(m.save) as t, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz2.arena x join indiz2.members m on m.email = x.email
      where x.week = w and x.win + x.lose > 0 and m.save is not null and m.banned is null and not m.hidden order by x.pts desc, x.win desc, x.email limit 50) q $$;
create or replace function indiz2.arena_top(who text, w date) returns jsonb language sql set search_path = '' as $$
  select indiz2.board('arena:' || $2, format('select indiz2.arena_list(%L)', $2), $1, (select jsonb_build_object('pts', x.pts, 'win', x.win, 'lose', x.lose) from indiz2.arena x where x.email = $1 and x.week = $2), 'pts', 'win') $$;
-- หน้าอารีน่า: คะแนนของเรา คู่ 6 คน (DATA.arena.foes) สุ่มจากคนที่คะแนนใกล้สุด 12 คน (DATA.arena.pool) คนที่ไม่อยู่ในชุดก่อนมาก่อน (ไม่ซ้ำคนที่สู้ไปแล้ววันนี้) อันดับ 50 คนแรก และประวัติ
-- lite = เกมรุ่นใหม่: รูนของคู่เป็นแบบย่อ และไม่ส่งอันดับ (โหลดด้วย indiz2_rank เมื่อเปิดดู)  ไม่ส่ง lite = แบบเต็ม ผู้เล่น AI ใช้อยู่ ห้ามเอาออก
drop function if exists public.indiz2_arena(text);
create or replace function public.indiz2_arena(token text, lite boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.arena; foes jsonb; top jsonb; log jsonb; pos bigint; b jsonb;
begin
  perform indiz2.limit_hits('arena:' || u.email, 120);
  if u.best <= 10 then perform indiz2.bad(400, 'ผ่านด่าน 1-10 ก่อน'); end if;
  a := indiz2.arena_row(u.email);
  insert into indiz2.arena (email, week, day) select m.email, a.week, a.day from indiz2.members m where m.best > 10 and m.save is not null and not exists (select 1 from indiz2.arena x where x.email = m.email)
    for no key update of m skip locked on conflict (email) do nothing; -- คนที่ยังไม่เคยเข้าอารีน่าก็เป็นคู่ได้ (ข้ามคนที่กำลังเล่นอยู่พอดี กันล็อกชนกัน)
  select coalesce(jsonb_agg(indiz2.arena_team(q.save) || jsonb_build_object('id', q.id, 'pts', q.p) order by q.p), '[]'::jsonb) into foes from (select n.* from (
    select m.save, x.id, indiz2.arena_pts(x, a.week) as p from indiz2.arena x join indiz2.members m on m.email = x.email
      where x.email <> u.email and m.save is not null and m.banned is null and not m.hidden and not exists (select 1 from indiz2.fights f where f.email = u.email and f.day = a.day and f.foe = x.email)
      order by abs(indiz2.arena_pts(x, a.week) - a.pts), random() limit 12) n order by coalesce(n.id = any(a.seen), false), random() limit 6) q;
  -- คู่ซ้อม 6 คน ไล่จากง่ายไปยาก (DATA.arena.bots): seed มาจากที่นี่ เลือกคู่ซ้อมอ่อนๆ เองไม่ได้
  select jsonb_agg(jsonb_build_array(floor(random() * 1000000000)::int, greatest(800, a.pts + d)) order by d) into b from unnest(array[-100, -60, -20, 20, 60, 100]) d;
  update indiz2.arena x set bots = b, seen = array(select (e->>'id')::uuid from jsonb_array_elements(foes) e) where x.email = u.email;
  select count(*) + 1 into pos from indiz2.arena x join indiz2.members m on m.email = x.email where x.week = a.week and x.win + x.lose > 0 and x.pts > a.pts and m.banned is null and not m.hidden;
  if $2 then foes := (select coalesce(jsonb_agg(indiz2.arena_thin(e) order by i), '[]'::jsonb) from jsonb_array_elements(foes) with ordinality as t(e, i)); else top := indiz2.arena_top(u.email, a.week); end if;
  -- def = เขามาบุกเรา  win และ delta มองจากฝั่งเรา
  select coalesce(jsonb_agg(jsonb_build_object('name', left(coalesce(q.name, ''), 16), 'def', q.def, 'win', q.win, 'delta', q.delta) order by q.id desc), '[]'::jsonb) into log from (
    select f.id, f.foe = u.email as def, m.save->>'name' as name, f.win <> (f.foe = u.email) as win, case when f.foe = u.email then f.foe_delta else f.delta end as delta
      from indiz2.fights f join indiz2.members m on m.email = case when f.foe = u.email then f.email else f.foe end where f.email = u.email or f.foe = u.email order by f.id desc limit 10) q;
  return jsonb_build_object('pts', a.pts, 'win', a.win, 'lose', a.lose, 'n', a.n, 'wait', case when a.n > 0 then greatest(1, ceil(3600 - extract(epoch from now() - a.n_at))::int) else 0 end, 'rank', case when a.win + a.lose > 0 then pos end, 'foes', foes, 'bots', b, 'log', log) || case when $2 then '{}'::jsonb else jsonb_build_object('top', top) end;
end $$;

-- กดสู้: เสียสิทธิ์ทันที แล้วได้ seed ไปคิดผล  foe = null คือคู่ซ้อม (pts = คะแนนของคู่ซ้อม)  เรียกจาก indiz2_arena_open และผู้เล่น AI เท่านั้น
create or replace function public.indiz2_arena_fight(token text, foe uuid, pts int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.arena; f indiz2.arena; m uuid := gen_random_uuid(); s int := floor(random() * 2000000000)::int;
begin
  if u.best <= 10 then perform indiz2.bad(400, 'ผ่านด่าน 1-10 ก่อน'); end if;
  a := indiz2.arena_row(u.email); if a.n >= 10 then perform indiz2.bad(409, 'สิทธิ์หมดแล้ว ได้คืนชั่วโมงละ 1 ครั้ง'); end if;
  if $2 is not null then
    select x.* into f from indiz2.arena x join indiz2.members q on q.email = x.email where x.id = $2 and x.email <> u.email and q.banned is null and not q.hidden and q.save is not null;
    if f.email is null or exists (select 1 from indiz2.fights q where q.email = u.email and q.foe = f.email and q.day = a.day) then perform indiz2.bad(404, 'คู่นี้สู้ไม่ได้แล้ว เลือกคู่ใหม่'); end if;
  end if;
  update indiz2.arena x set n = x.n + 1, match = m, seed = s, bot = null, foe = f.email,
    foe_pts = case when f.email is null then least(greatest(coalesce($3, a.pts), a.pts - 150, 800), a.pts + 150) else indiz2.arena_pts(f, a.week) end where x.email = u.email;
  return jsonb_build_object('match', m, 'seed', s, 'n', a.n + 1);
end $$;

-- เริ่มสู้จาก Edge Function: key = รหัสที่เกมสุ่มมา 1 ครั้งต่อไฟต์ ส่งซ้ำได้ (สู้จบแล้วได้ผลเดิม ยังไม่จบได้คู่เดิม) ไม่เสียสิทธิ์ซ้ำ
-- ทีมทั้งสองฝั่งอ่านจากเซฟบนเซิร์ฟเวอร์ team = ลำดับทีมบุกที่เลือก (ใช้เฉพาะตัวที่มีในเซฟ)  bot = seed ของคู่ซ้อมที่เสนอไว้
create or replace function public.indiz2_arena_open(token text, key uuid, foe uuid, bot int, team jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.arena; p int; mine jsonb; them jsonb;
begin
  perform indiz2.limit_hits('arenago:' || u.email, 60);
  if $2 is null or jsonb_typeof($5) is distinct from 'array' then perform indiz2.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  a := indiz2.arena_row(u.email);
  if a.last->>'match' = $2::text then return jsonb_build_object('done', a.last); end if;
  mine := indiz2.arena_team(u.save || jsonb_build_object('arena', jsonb_build_object('def', $5)));
  if mine is null or mine->'team' = '[]'::jsonb then perform indiz2.bad(400, 'ทีมนี้ยังไม่มีฮีโร่'); end if;
  if a.match is distinct from $2 then
    if $3 is null then
      select (e->>1)::int into p from jsonb_array_elements(coalesce(a.bots, '[]'::jsonb)) e where (e->>0)::int = $4 limit 1;
      if p is null then perform indiz2.bad(404, 'คู่นี้สู้ไม่ได้แล้ว เลือกคู่ใหม่'); end if;
    end if;
    perform public.indiz2_arena_fight($1, $3, p);
    update indiz2.arena x set match = $2, bot = case when $3 is null then $4 end where x.email = u.email returning * into a;
  end if;
  if a.foe is not null then select indiz2.arena_team(m.save) || jsonb_build_object('id', x.id) into them from indiz2.members m join indiz2.arena x on x.email = m.email where m.email = a.foe; end if;
  return jsonb_build_object('match', a.match, 'seed', a.seed, 'n', a.n, 'me', mine || jsonb_build_object('pts', a.pts), 'foe', them || jsonb_build_object('pts', a.foe_pts), 'bot', a.bot, 'foe_pts', a.foe_pts);
end $$;

-- ส่งผลของครั้งที่กดสู้ไว้ (ครั้งละ 1 หน ส่งซ้ำได้ผลเดิม) สูตรคะแนนตรงกับ arenaDelta ใน game/core.js
create or replace function public.indiz2_arena_end(token text, match uuid, win boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.arena; d int; fd int := 0; who text; w boolean := coalesce($3, false);
begin
  a := indiz2.arena_row(u.email); if a.last->>'match' = $2::text then return a.last; end if;
  if a.match is null or a.match is distinct from $2 then perform indiz2.bad(404, 'ไม่พบการสู้ครั้งนี้'); end if;
  d := case when w then greatest(10, least(30, 20 + (a.foe_pts - a.pts) / 20)) else greatest(800 - a.pts, -greatest(5, least(15, 10 - (a.foe_pts - a.pts) / 40))) end;
  update indiz2.arena x set pts = x.pts + d, win = x.win + case when w then 1 else 0 end, lose = x.lose + case when w then 0 else 1 end, match = null, foe = null, bot = null, last = jsonb_build_object('match', a.match, 'win', w, 'pts', x.pts + d, 'delta', d) where x.email = u.email;
  if a.foe is not null then -- ฝ่ายรับ: กันได้ +5 กันไม่ได้ -5
    select x.email into who from indiz2.arena x where x.email = a.foe for update skip locked; -- ถ้าอีกฝั่งกำลังส่งผลอยู่พอดี ข้ามคะแนนฝ่ายรับ กันรอกันไปมา
    if who is not null then fd := case when w then -5 else 5 end;
      update indiz2.arena x set pts = greatest(800, indiz2.arena_pts(x, a.week) + fd), win = case when x.week = a.week then x.win else 0 end, lose = case when x.week = a.week then x.lose else 0 end, week = a.week where x.email = a.foe; end if;
    insert into indiz2.fights (email, foe, day, win, delta, foe_delta) select u.email, a.foe, a.day, w, d, fd where exists (select 1 from indiz2.members q where q.email = a.foe);
    delete from indiz2.fights where at < now() - interval '14 days';
  end if;
  return jsonb_build_object('match', a.match, 'win', w, 'pts', a.pts + d, 'delta', d);
end $$;

-- 50 คนที่ขึ้นหอคอยได้สูงสุด (มีช่อง email ใช้ผ่าน indiz2.board เท่านั้น)
create or replace function indiz2.tower_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.s->>'name', ''), 16), 'icon', q.icon, 'frame', indiz2.face_frame(q.s), 'star', indiz2.num(q.s->'heroes'->q.icon->'star'), 'kills', indiz2.num(q.s->'kills'), 'best', q.best, 'f', q.f,
    'team', indiz2.stage_team(jsonb_build_object('heroes', q.s->'heroes', 'runes', q.s->'runes', 'team', q.s->'used'->'tower'))) order by q.f desc, q.best desc, q.seen desc), '[]'::jsonb) from (
    select m.email, m.best, m.seen, m.save as s, least(indiz2.num(m.save->'tower'), 200) as f, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz2.members m
      where m.save is not null and m.banned is null and not m.hidden and indiz2.num(m.save->'tower') > 0 order by f desc, m.best desc, m.seen desc limit 50) q $$;
-- หน้าอันดับผู้เล่น แท็บหอคอยและอารีน่า (แท็บด่านใช้ indiz2_map) ดูได้แม้ยังไม่ปลดล็อกอารีน่า  f = ชั้นที่ผ่านแล้ว ทีมหอคอย = ทีมที่ผ่านชั้นล่าสุด (save.used.tower)
create or replace function public.indiz2_rank(token text, kind text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); w date;
begin
  perform indiz2.limit_hits('rank:' || u.email, 120);
  if $2 = 'arena' then return jsonb_build_object('list', indiz2.arena_top(u.email, (select n.w from indiz2.arena_now() n))); end if;
  if $2 = 'raid' then -- ดาเมจบอสโลกสัปดาห์นี้ (raid_list ใน raid.sql) ใช้ตารางที่จำไว้ร่วมกับ indiz2_raid
    select n.w into w from indiz2.arena_now() n;
    return jsonb_build_object('list', indiz2.board('raid:' || w, format('select indiz2.raid_list(%L)', w), u.email, (select jsonb_build_object('dmg', x.dmg) from indiz2.raid_hits x where x.email = u.email and x.week = w), 'dmg', 'none'));
  end if;
  if $2 is distinct from 'tower' then perform indiz2.bad(400, 'ไม่มีอันดับนี้'); end if;
  return jsonb_build_object('list', indiz2.board('tower', 'select indiz2.tower_list()', u.email, jsonb_build_object('f', least(indiz2.num(u.save->'tower'), 200), 'best', u.best), 'f', 'best'));
end $$;

revoke all on all functions in schema indiz2 from public;
revoke all on function public.indiz2_arena(text, boolean), public.indiz2_rank(text, text) from public;
grant execute on function public.indiz2_arena(text, boolean), public.indiz2_rank(text, text) to anon;
-- เริ่มสู้และส่งผลได้เฉพาะเซิร์ฟเวอร์ (Supabase ให้สิทธิ์ anon กับฟังก์ชันใหม่เอง จึงต้องถอนตรงๆ)
revoke all on function public.indiz2_arena_open(text, uuid, uuid, int, jsonb), public.indiz2_arena_fight(text, uuid, int), public.indiz2_arena_end(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.indiz2_arena_open(text, uuid, uuid, int, jsonb), public.indiz2_arena_fight(text, uuid, int), public.indiz2_arena_end(text, uuid, boolean) to service_role;

-- ==================== raid.sql
-- บอสโลกของ Indiz Idle บน Supabase: เลือดบอสก้อนเดียวของทุกคนรายสัปดาห์ จำกัดจำนวนครั้งต่อวัน และอันดับดาเมจ
-- วิธีใช้: รัน setup.sql และ arena.sql ก่อน (ใช้ indiz2.arena_now) แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตัวเลขต้องตรงกับ DATA.raid ใน game/core.js: เปิดเมื่อผ่านด่าน 20 วันละ 3 ครั้ง เลือดต่ำสุด 1000000 รับดาเมจต่อครั้งไม่เกิน 600000
-- ดาเมจคิดที่ Edge Function `arena` (supabase/functions/arena/) เครื่องผู้เล่นเรียก indiz2_raid_open/fight/end เองไม่ได้ มีสิทธิ์เฉพาะ service_role
-- ดาวกับรูนยังมาจากเซฟที่เครื่องผู้เล่นส่ง จึงยังห้ามผูกรางวัลใหญ่กับอันดับ
create table if not exists indiz2.raid (week date primary key, max bigint not null, total bigint not null default 0); -- max = เลือดบอสของสัปดาห์นั้น
create table if not exists indiz2.raid_hits (
  email text not null references indiz2.members on delete cascade, week date not null references indiz2.raid, day date not null, n int not null default 0, dmg bigint not null default 0, best bigint not null default 0,
  match uuid, primary key (email, week)); -- match = ครั้งที่กดสู้แล้วแต่ยังไม่ส่งผล
create index if not exists raid_top on indiz2.raid_hits (week, dmg desc);
alter table indiz2.raid_hits add column if not exists seed int, add column if not exists last jsonb; -- last = ผลครั้งล่าสุด { match, hit } ส่งซ้ำแล้วได้ผลเดิม
alter table indiz2.raid enable row level security;
alter table indiz2.raid_hits enable row level security;

-- แถวของผู้เล่นในสัปดาห์นี้ที่ปรับวันแล้ว (ล็อกแถวไว้) สัปดาห์ใหม่ เลือดบอส = ดาเมจรวมของสัปดาห์ก่อน แต่ไม่ต่ำกว่า 1000000
create or replace function indiz2.raid_row(who text) returns indiz2.raid_hits language plpgsql set search_path = '' as $$
declare a indiz2.raid_hits; t record;
begin
  select * into t from indiz2.arena_now();
  insert into indiz2.raid (week, max) values (t.w, greatest(1000000, coalesce((select r.total from indiz2.raid r where r.week = t.w - 7), 0))) on conflict (week) do nothing;
  insert into indiz2.raid_hits (email, week, day) values (who, t.w, t.d) on conflict (email, week) do nothing;
  update indiz2.raid_hits x set n = case when x.day = t.d then x.n else 0 end, day = t.d where x.email = who and x.week = t.w returning * into a;
  return a;
end $$;
-- สถานะที่ส่งให้เกม: เลือดบอส จำนวนครั้ง ดาเมจของเรา อันดับ และเลือดสุดท้ายของสัปดาห์ก่อนที่เราร่วมตี
create or replace function indiz2.raid_state(a indiz2.raid_hits) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('week', a.week, 'max', r.max, 'total', r.total, 'n', a.n, 'dmg', a.dmg, 'best', a.best,
    'people', (select count(*) from indiz2.raid_hits x where x.week = a.week and x.dmg > 0),
    'rank', case when a.dmg > 0 then (select count(*) + 1 from indiz2.raid_hits x join indiz2.members m on m.email = x.email where x.week = a.week and x.dmg > a.dmg and m.banned is null and not m.hidden) end,
    'prev', (select jsonb_build_object('week', p.week, 'max', p.max, 'total', p.total) from indiz2.raid_hits x join indiz2.raid p on p.week = x.week where x.email = a.email and x.week < a.week and x.dmg > 0 order by x.week desc limit 1))
  from indiz2.raid r where r.week = a.week $$;

-- อันดับดาเมจ 50 คนแรก (มีช่อง email ใช้ผ่าน indiz2.board เท่านั้น)
create or replace function indiz2.raid_list(w date) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.save->>'name', ''), 16), 'icon', q.icon, 'frame', indiz2.face_frame(q.save), 'star', indiz2.num(q.save->'heroes'->q.icon->'star'), 'kills', indiz2.num(q.save->'kills'), 'best', q.stage, 'dmg', q.dmg, 'team', indiz2.stage_team(q.save)) order by q.dmg desc, q.email), '[]'::jsonb) from (
    select x.email, x.dmg, m.save, m.best as stage, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz2.raid_hits x join indiz2.members m on m.email = x.email
      where x.week = $1 and x.dmg > 0 and m.save is not null and m.banned is null and not m.hidden order by x.dmg desc, x.email limit 50) q $$;
-- หน้าบอสโลก: สถานะและอันดับ 50 คนแรก  ส่งเฉพาะชื่อ รูป ดาว ทีมลงด่าน ห้ามส่งอีเมล
-- lite = เกมรุ่นใหม่: ไม่ส่งอันดับ (โหลดด้วย indiz2_rank ใน arena.sql เมื่อเปิดดู)  ไม่ส่ง lite = แบบเต็ม ผู้เล่น AI ใช้อยู่ ห้ามเอาออก
drop function if exists public.indiz2_raid(text);
create or replace function public.indiz2_raid(token text, lite boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.raid_hits;
begin
  perform indiz2.limit_hits('raid:' || u.email, 120);
  if u.best <= 20 then perform indiz2.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz2.raid_row(u.email);
  if $2 then return indiz2.raid_state(a); end if;
  return indiz2.raid_state(a) || jsonb_build_object('top', indiz2.board('raid:' || a.week, format('select indiz2.raid_list(%L)', a.week), u.email, jsonb_build_object('dmg', a.dmg), 'dmg', 'none'));
end $$;

-- กดสู้: เสียสิทธิ์ทันที แล้วได้ seed ไปคิดผล  เรียกจาก indiz2_raid_open และผู้เล่น AI เท่านั้น
create or replace function public.indiz2_raid_fight(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.raid_hits; m uuid := gen_random_uuid(); s int := floor(random() * 2000000000)::int;
begin
  if u.best <= 20 then perform indiz2.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz2.raid_row(u.email); if a.n >= 3 then perform indiz2.bad(409, 'วันนี้ครบแล้ว กลับมาใหม่พรุ่งนี้'); end if;
  update indiz2.raid_hits x set n = x.n + 1, match = m, seed = s where x.email = u.email and x.week = a.week;
  return jsonb_build_object('match', m, 'seed', s, 'n', a.n + 1);
end $$;

-- เริ่มสู้จาก Edge Function: key = รหัสที่เกมสุ่มมา 1 ครั้งต่อไฟต์ ส่งซ้ำได้ (สู้จบแล้วได้ผลเดิม แม้ข้ามสัปดาห์) ไม่เสียสิทธิ์ซ้ำ  ทีมอ่านจากเซฟบนเซิร์ฟเวอร์ team = ลำดับทีมที่เลือก (ใช้เฉพาะตัวที่มีในเซฟ)
create or replace function public.indiz2_raid_open(token text, key uuid, team jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.raid_hits; o indiz2.raid_hits; mine jsonb;
begin
  perform indiz2.limit_hits('raidgo:' || u.email, 60);
  if $2 is null or jsonb_typeof($3) is distinct from 'array' then perform indiz2.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  a := indiz2.raid_row(u.email);
  select x.* into o from indiz2.raid_hits x where x.email = u.email and x.last->>'match' = $2::text limit 1; if o.email is not null then return jsonb_build_object('done', indiz2.raid_state(a) || o.last); end if;
  mine := indiz2.arena_team(u.save || jsonb_build_object('arena', jsonb_build_object('def', $3)));
  if mine is null or mine->'team' = '[]'::jsonb then perform indiz2.bad(400, 'ทีมนี้ยังไม่มีฮีโร่'); end if;
  if a.match is distinct from $2 then
    perform public.indiz2_raid_fight($1);
    update indiz2.raid_hits x set match = $2 where x.email = u.email and x.week = a.week returning * into a;
  end if;
  return jsonb_build_object('match', a.match, 'seed', a.seed, 'week', a.week, 'me', mine);
end $$;

-- ส่งดาเมจของครั้งที่กดสู้ไว้ (ครั้งละ 1 หน ส่งซ้ำได้ผลเดิม)  hit = ดาเมจของครั้งนี้หลังตัดเพดาน
create or replace function public.indiz2_raid_end(token text, match uuid, dmg bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); a indiz2.raid_hits; d bigint := least(600000, greatest(0, coalesce($3, 0)));
begin
  a := indiz2.raid_row(u.email); if a.last->>'match' = $2::text then return indiz2.raid_state(a) || a.last; end if;
  if a.match is null or a.match is distinct from $2 then perform indiz2.bad(404, 'ไม่พบการสู้ครั้งนี้'); end if;
  update indiz2.raid_hits x set dmg = x.dmg + d, best = greatest(x.best, d), match = null, last = jsonb_build_object('match', $2, 'hit', d) where x.email = u.email and x.week = a.week returning * into a;
  update indiz2.raid r set total = r.total + d where r.week = a.week;
  return indiz2.raid_state(a) || a.last;
end $$;

revoke all on all functions in schema indiz2 from public;
revoke all on function public.indiz2_raid(text, boolean) from public;
grant execute on function public.indiz2_raid(text, boolean) to anon;
-- เริ่มสู้และส่งดาเมจได้เฉพาะเซิร์ฟเวอร์ (Supabase ให้สิทธิ์ anon กับฟังก์ชันใหม่เอง จึงต้องถอนตรงๆ)
revoke all on function public.indiz2_raid_open(text, uuid, jsonb), public.indiz2_raid_fight(text), public.indiz2_raid_end(text, uuid, bigint) from public, anon, authenticated;
grant execute on function public.indiz2_raid_open(text, uuid, jsonb), public.indiz2_raid_fight(text), public.indiz2_raid_end(text, uuid, bigint) to service_role;

-- ==================== admin.sql
-- หลังบ้านแอดมินของ Indiz Idle (หน้าเว็บอยู่ที่ game/admin/)  ต้องรัน setup.sql ก่อน แล้วรันไฟล์นี้ใน SQL Editor (รันซ้ำได้)
-- ตั้งแอดมิน: Supabase > Authentication > Users > Add user (อีเมล + รหัสผ่าน ติ๊ก Auto Confirm) แล้วรัน  select indiz.admin_add('อีเมล');
-- ถอนสิทธิ์:  select indiz.admin_drop('อีเมล');    ดูรายชื่อ:  select * from indiz.admins;
-- สิทธิ์ผูกกับ uid ไม่ใช่อีเมล คนที่สมัครบัญชีเองจึงเข้าไม่ได้  ทุกฟังก์ชัน indiz2_admin_* ต้องเรียก indiz2.admin() เป็นบรรทัดแรกเสมอ
create table if not exists indiz2.audit (id bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, act text not null, email text, data jsonb, key text unique);
create index if not exists audit_email on indiz2.audit (email, id);
alter table indiz2.audit enable row level security;


-- อีเมลของแอดมินที่เรียกอยู่ ไม่ใช่แอดมิน = 403
create or replace function indiz2.admin() returns text language plpgsql stable set search_path = '' as $$
declare e text;
begin select a.email into e from indiz.admins a where a.uid = auth.uid(); if e is null then perform indiz2.bad(403, 'บัญชีนี้ไม่มีสิทธิ์แอดมิน'); end if; return e; end $$;

-- ops = { "add": { ช่อง: ตัวเลข }, "set": { ช่อง: ตัวเลข } }  ชื่อช่องอยู่ใน OPS ของ game/core.js เกมล้างค่าอีกชั้นตอนทำจริง
create or replace function indiz2.check_ops(ops jsonb) returns void language plpgsql set search_path = '' as $$
declare h text; k text; v jsonb; n int := 0;
begin
  if jsonb_typeof(ops) is distinct from 'object' then perform indiz2.bad(400, 'รายการไม่ถูกต้อง'); end if;
  for h, v in select * from jsonb_each(ops) loop
    if h not in ('add', 'set') or jsonb_typeof(v) <> 'object' then perform indiz2.bad(400, 'รายการไม่ถูกต้อง'); end if;
  end loop;
  for k, v in select e.key, e.value from jsonb_each(ops) o, jsonb_each(o.value) e loop
    n := n + 1; if k !~ '^[a-z0-9_]+(\.[a-z0-9_]+){0,2}$' or jsonb_typeof(v) <> 'number' then perform indiz2.bad(400, 'รายการไม่ถูกต้อง'); end if;
  end loop;
  if n < 1 or n > 60 then perform indiz2.bad(400, 'ต้องมี 1 ถึง 60 รายการ'); end if;
end $$;

-- อีเมลของสมาชิกที่ยืนยันด้วย Google แล้ว  จับคู่แบบเดียวกับ indiz2_login: อีเมลตรงกันก่อน ไม่มีจึงใช้กล่อง Gmail เดียวกันที่ด่านไกลสุด (แก้ที่หนึ่งต้องแก้อีกที่)
create or replace function indiz2.googled() returns text[] language sql stable set search_path = '' as $$
  select coalesce(array_agg(distinct y.e) filter (where y.e is not null), '{}') from (
    select coalesce((select m.email from indiz2.members m where m.email = i.e), (select m.email from indiz2.members m where indiz2.mailbox(m.email) = indiz2.mailbox(i.e) order by m.best desc, m.created limit 1)) as e
    from (select distinct lower(btrim(x.identity_data->>'email')) as e from auth.identities x where x.provider = 'google' and x.identity_data->>'email_verified' = 'true') i) y $$;

-- ---------- ฟังก์ชันที่หน้าแอดมินเรียก
create or replace function public.indiz2_admin_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin
  return (select jsonb_build_object('email', a, 'members', count(*), 'today', count(*) filter (where m.seen > now() - interval '1 day'), 'banned', count(*) filter (where m.banned is not null), 'google', count(*) filter (where m.email = any(indiz2.googled())), 'ai', count(*) filter (where m.email like '%@ai.indiz'),
    'pending', (select count(*) from indiz2.mail x where x.done is null and (x.until is null or x.until > now()))) from indiz2.members m);
end $$;

-- google = true เฉพาะคนที่ผูก Google แล้ว, false เฉพาะคนที่ยังไม่ผูก (ไม่รวมผู้เล่น AI จาก ai.sql), null ทุกคน
drop function if exists public.indiz2_admin_list(text, text, int);
create or replace function public.indiz2_admin_list(q text, sort text, page int, google boolean default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); f text := lower(btrim(coalesce($1, ''))); r jsonb; n bigint; g text[] := indiz2.googled();
begin
  select count(*) into n from indiz2.members m where (f = '' or strpos(m.email, f) > 0 or strpos(lower(coalesce(m.save->>'name', '')), f) > 0) and ($4 is null or (m.email = any(g)) = $4 and m.email not like '%@ai.indiz');
  select coalesce(jsonb_agg(to_jsonb(t) - 'o' order by t.o), '[]'::jsonb) into r from (
    select m.email, m.best, m.seen, m.created, m.days, m.banned, m.hidden, m.email = any(g) as google, m.save->>'name' as name, m.save->'gems' as gems, m.save->'gold' as gold, m.save->'kills' as kills, m.save->'pulls' as pulls, m.save->'tower' as tower,
      (select count(*) from jsonb_object_keys(case when jsonb_typeof(m.save->'heroes') = 'object' then m.save->'heroes' else '{}'::jsonb end)) as heroes,
      (select count(*) from indiz2.mail x where x.email = m.email and x.done is null and (x.until is null or x.until > now())) as pending,
      row_number() over (order by case $2 when 'best' then m.best when 'gems' then indiz2.num(m.save->'gems') when 'created' then extract(epoch from m.created) when 'days' then m.days when 'pulls' then indiz2.num(m.save->'pulls') else extract(epoch from m.seen) end desc, m.email) as o
    from indiz2.members m where (f = '' or strpos(m.email, f) > 0 or strpos(lower(coalesce(m.save->>'name', '')), f) > 0) and ($4 is null or (m.email = any(g)) = $4 and m.email not like '%@ai.indiz')
    order by o limit 50 offset greatest(coalesce($3, 0), 0) * 50) t;
  return jsonb_build_object('total', n, 'list', r);
end $$;

create or replace function public.indiz2_admin_get(email text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); m indiz2.members;
begin
  select * into m from indiz2.members x where x.email = $1; if m.email is null then perform indiz2.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  return jsonb_build_object('email', m.email, 'best', m.best, 'seen', m.seen, 'created', m.created, 'days', m.days, 'banned', m.banned, 'hidden', m.hidden, 'google', m.email = any(indiz2.googled()), 'save', m.save,
    'backups', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'at', b.at, 'day', b.day, 'best', b.save->'best', 'gems', b.save->'gems', 'gold', b.save->'gold') order by b.id desc), '[]'::jsonb) from indiz2.backups b where b.email = m.email),
    'mail', (select coalesce(jsonb_agg(to_jsonb(t) - 'email' order by t.id desc), '[]'::jsonb) from (select * from indiz2.mail x where x.email = m.email order by x.id desc limit 30) t),
    'audit', (select coalesce(jsonb_agg(to_jsonb(t) - 'key' order by t.id desc), '[]'::jsonb) from (select * from indiz2.audit x where x.email = m.email order by x.id desc limit 30) t));
end $$;

-- email = null ส่งให้ทุกบัญชีที่มีอยู่ตอนนี้และไม่ถูกระงับ (เพิ่มได้อย่างเดียว ห้าม set หรือลด)  key = รหัสของการกดครั้งนั้น กดซ้ำหรือเน็ตหลุดแล้วส่งใหม่จะไม่แจกซ้ำ
-- kind = gift thanks sorry info  รายการที่มี set หรือลดค่าเป็น fix เสมอ (มีผลทันที ไม่เข้ากล่อง ไม่หมดอายุ)  days = รับได้กี่วัน (null หรือ 0 = ไม่หมดเวลา)  ops ว่างได้ถ้ามีข้อความ
drop function if exists public.indiz2_admin_send(text, jsonb, text, text);
create or replace function public.indiz2_admin_send(email text, ops jsonb, note text, key text, title text default null, kind text default null, days int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); n int; t text := left(btrim(coalesce($3, '')), 500); h text := left(btrim(coalesce($5, '')), 60); k text := coalesce($6, 'gift'); e timestamptz;
begin
  if $2 = '{}'::jsonb then if t = '' then perform indiz2.bad(400, 'ต้องมีของหรือข้อความอย่างน้อยหนึ่งอย่าง'); end if; else perform indiz2.check_ops($2); end if;
  if coalesce(length($4), 0) not between 8 and 80 then perform indiz2.bad(400, 'ไม่มีรหัสรายการ'); end if;
  if k not in ('gift', 'thanks', 'sorry', 'info') then perform indiz2.bad(400, 'ประเภทจดหมายไม่ถูกต้อง'); end if;
  if coalesce($7, 0) not between 0 and 365 then perform indiz2.bad(400, 'จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365'); end if;
  if $2 ? 'set' or exists (select 1 from jsonb_each(coalesce($2->'add', '{}'::jsonb)) v where v.value::numeric < 0) then
    if $1 is null then perform indiz2.bad(400, 'แจกทุกคนใช้ได้เฉพาะการเพิ่ม'); end if; k := 'fix';
  elsif $7 > 0 then e := now() + make_interval(days => $7); end if;
  insert into indiz2.audit (who, act, email, data, key) values (a, case when $1 is null then 'send_all' else 'send' end, $1, jsonb_build_object('ops', $2, 'note', t, 'title', h, 'kind', k, 'until', e), $4) on conflict do nothing;
  if not found then return '{"count": 0, "again": true}'::jsonb; end if;
  if $1 is not null then perform indiz2.backup($1); end if;
  insert into indiz2.mail (email, ops, note, by, title, kind, until) select m.email, $2, t, a, h, k, e from indiz2.members m where case when $1 is null then m.banned is null else m.email = $1 end;
  get diagnostics n = row_count; if n = 0 then perform indiz2.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  return jsonb_build_object('count', n);
end $$;

-- ยกเลิกรายการที่ผู้เล่นยังไม่ได้รับ (ถ้าเกมรับไปแล้วแต่ยังไม่ได้ส่งเซฟกลับ จะยกเลิกไม่ทัน)
create or replace function public.indiz2_admin_cancel(id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); x indiz2.mail;
begin
  delete from indiz2.mail d where d.id = $1 and d.done is null returning * into x; if x.id is null then perform indiz2.bad(404, 'รับไปแล้วหรือไม่มีรายการนี้'); end if;
  insert into indiz2.audit (who, act, email, data) values (a, 'cancel', x.email, jsonb_build_object('ops', x.ops, 'note', x.note)); return '{"ok": true}'::jsonb;
end $$;

-- banned = เหตุผล (ผู้เล่นเห็น) หรือ null = ปลด
create or replace function public.indiz2_admin_flag(email text, banned text, hidden boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); b text := nullif(left(btrim(coalesce($2, '')), 200), '');
begin
  update indiz2.members m set banned = b, hidden = coalesce($3, false) where m.email = $1; if not found then perform indiz2.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  insert into indiz2.audit (who, act, email, data) values (a, 'flag', $1, jsonb_build_object('banned', b, 'hidden', coalesce($3, false))); return '{"ok": true}'::jsonb;
end $$;

create or replace function public.indiz2_admin_restore(email text, id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); r text;
begin
  r := indiz2.restore($1, $2); if r <> 'กู้แล้ว' then perform indiz2.bad(404, r); end if;
  insert into indiz2.audit (who, act, email, data) values (a, 'restore', $1, jsonb_build_object('backup', $2)); return '{"ok": true}'::jsonb;
end $$;

create or replace function public.indiz2_admin_log(page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(to_jsonb(t) - 'key' order by t.id desc), '[]'::jsonb) from (select * from indiz2.audit x order by x.id desc limit 50 offset greatest(coalesce($1, 0), 0) * 50) t)); end $$;

-- ข้อมูลสรุปเมต้าฮีโร่ (game/admin/meta.js): คนละ 1 แถว ไม่มีชื่อและอีเมล  ai = true รวมผู้เล่น AI
-- teams = ทีมที่ใช้ในแต่ละอันดับ  หอคอยกับบอสโลกอ่านจาก save.used เซฟเก่าที่ยังไม่มีได้ช่องว่าง
create or replace function public.indiz2_admin_meta(ai boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('best', m.best, 'tower', indiz2.num(m.save->'tower'), 'pts', r.pts, 'win', r.win, 'lose', r.lose, 'raid', (select h.best from indiz2.raid_hits h where h.email = m.email and h.best > 0 order by h.week desc limit 1),
    'own', (select coalesce(jsonb_object_agg(e.k, indiz2.num(e.v->'star')), '{}'::jsonb) from jsonb_each(case when jsonb_typeof(m.save->'heroes') = 'object' then m.save->'heroes' else '{}'::jsonb end) e(k, v)),
    'teams', jsonb_build_object('stage', (select coalesce(jsonb_agg(t->'id'), '[]'::jsonb) from jsonb_array_elements(indiz2.stage_team(m.save)) t), 'arena', indiz2.arena_team(m.save)->'team', 'tower', coalesce(m.save->'used'->'tower', '[]'::jsonb), 'raid', coalesce(m.save->'used'->'raid', '[]'::jsonb)))), '[]'::jsonb)
  from indiz2.members m left join indiz2.arena r on r.email = m.email where m.save is not null and m.banned is null and not m.hidden and (coalesce($1, false) or m.email not like '%@ai.indiz')));
end $$;

-- ตู้เรทอัพ (ตาราง indiz2.banners ใน setup.sql ผู้ใช้ให้ทำ 2027-01-02): รายการทั้งหมด รวมที่รอเปิดและปิดแล้ว
create or replace function public.indiz2_admin_banners() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'list', (select coalesce(jsonb_agg(indiz2.banner_json(b) order by b.start desc, b.id), '[]'::jsonb) from indiz2.banners b)); end $$;
-- id ว่าง = สร้างใหม่  ssr = SSR อีก 4 องค์ (ไม่รวม up)  เปิดแล้วเปลี่ยนฮีโร่และวันเปิดไม่ได้ เพราะผู้เล่นสุ่มและนับภารกิจตู้ไปแล้ว  ฮีโร่เป็น SSR จริงไหม หน้าแอดมินเลือกจากรายชื่อในเกมให้ และเกมข้ามตู้ที่มีตัวไม่ถูกต้อง
create or replace function public.indiz2_admin_banner_set(id text, name text, en text, up text, ssr jsonb, start timestamptz, stop timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); b indiz2.banners; n text := btrim(coalesce($2, '')); e text := btrim(coalesce($3, '')); l text[]; s timestamptz := greatest($6, now()); k text; i int := 1;
begin
  if n = '' or length(n) > 24 or length(e) > 24 or n ~ '[<>&"''`[:cntrl:]]' or e ~ '[<>&"''`[:cntrl:]]' then perform indiz2.bad(400, 'ชื่อตู้ต้องมี 1 ถึง 24 ตัวอักษร และไม่มีเครื่องหมายพิเศษ'); end if;
  if $6 is null then perform indiz2.bad(400, 'ใส่วันเปิดตู้'); end if;
  if jsonb_typeof($5) is distinct from 'array' or coalesce($4, '') !~ '^[a-z]{2,20}$' then perform indiz2.bad(400, 'เลือกฮีโร่ไม่ครบ'); end if;
  select array_agg(x.v order by x.o) into l from jsonb_array_elements_text($5) with ordinality x(v, o);
  if coalesce(cardinality(l), 0) <> 4 or exists (select 1 from unnest(l) x where x is null or x !~ '^[a-z]{2,20}$') or (select count(distinct x) from unnest(l || $4) x) <> 5 then perform indiz2.bad(400, 'ต้องเลือก SSR อีก 4 องค์ ไม่ซ้ำกัน'); end if;
  l := array[$4] || l; lock table indiz2.banners in share row exclusive mode;
  if $1 is not null then
    select * into b from indiz2.banners x where x.id = $1; if b.id is null then perform indiz2.bad(404, 'ไม่พบตู้นี้'); end if;
    if b.start <= now() then if b.up <> $4 or not (b.ssr @> l and l @> b.ssr) then perform indiz2.bad(400, 'ตู้นี้เปิดแล้ว เปลี่ยนฮีโร่ไม่ได้ ให้ปิดตู้แล้วสร้างใหม่'); end if; s := b.start; l := b.ssr; end if;
  end if;
  if $7 is not null and $7 <= greatest(s, now()) then perform indiz2.bad(400, 'วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง'); end if;
  if exists (select 1 from indiz2.banners x where x.id is distinct from $1 and x.up = $4 and x.start < coalesce($7, 'infinity') and coalesce(x.stop, 'infinity') > s) then perform indiz2.bad(409, 'ฮีโร่เรทอัพตัวนี้มีอีกตู้ที่เปิดช่วงเดียวกัน'); end if;
  -- เปิดพร้อมกันได้ไม่เกิน 4 ตู้ (แถบซ้ายในเกมมีที่เท่านี้)  นับ ณ เวลาที่แต่ละตู้เริ่มเปิด
  if exists (select 1 from (select s as t union select x.start from indiz2.banners x where x.id is distinct from $1 and x.start > s and x.start < coalesce($7, 'infinity')) p where (select count(*) from indiz2.banners y where y.id is distinct from $1 and y.start <= p.t and coalesce(y.stop, 'infinity') > p.t) >= 4) then perform indiz2.bad(409, 'เปิดพร้อมกันได้ไม่เกิน 4 ตู้'); end if;
  if b.id is null then
    k := 'up_' || $4 || '_' || to_char(s at time zone 'Asia/Bangkok', 'YYMMDD'); while exists (select 1 from indiz2.banners x where x.id = k || case when i > 1 then '_' || i else '' end) loop i := i + 1; end loop; k := k || case when i > 1 then '_' || i else '' end;
    insert into indiz2.banners (id, name, en, up, ssr, start, stop) values (k, n, e, $4, l, s, $7);
  else k := b.id; update indiz2.banners x set name = n, en = e, up = $4, ssr = l, start = s, stop = $7, at = now() where x.id = k; end if;
  insert into indiz2.audit (who, act, data) values (a, case when b.id is null then 'banner_new' else 'banner_set' end, jsonb_build_object('banner', k, 'title', n, 'ssr', to_jsonb(l), 'start', s, 'stop', $7)); return jsonb_build_object('id', k);
end $$;
-- เปิดอยู่ = ปิดทันที (ผู้เล่นยังรับรางวัลภารกิจที่ครบแล้วได้)  ยังไม่เปิด = ลบทิ้ง
create or replace function public.indiz2_admin_banner_off(id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); b indiz2.banners;
begin
  lock table indiz2.banners in share row exclusive mode; select * into b from indiz2.banners x where x.id = $1; if b.id is null then perform indiz2.bad(404, 'ไม่พบตู้นี้'); end if;
  if b.start > now() then delete from indiz2.banners x where x.id = $1; elsif b.stop is null or b.stop > now() then update indiz2.banners x set stop = now(), at = now() where x.id = $1; else perform indiz2.bad(409, 'ตู้นี้ปิดไปแล้ว'); end if;
  insert into indiz2.audit (who, act, data) values (a, case when b.start > now() then 'banner_del' else 'banner_off' end, jsonb_build_object('banner', b.id, 'title', b.name)); return '{"ok": true}'::jsonb;
end $$;

-- ดันเจี้ยนพิเศษ (ตาราง indiz2.souls ใน setup.sql ผู้ใช้ให้ทำ 2027-01-02): รอบเปิดทั้งหมด
create or replace function public.indiz2_admin_souls() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'list', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'soul', x.soul, 'start', floor(extract(epoch from x.start) * 1000), 'stop', floor(extract(epoch from x.stop) * 1000)) order by x.start desc, x.id desc), '[]'::jsonb) from indiz2.souls x)); end $$;
-- id ว่าง = รอบใหม่ (วันเปิดที่ผ่านมาแล้ว = เปิดทันที)  รอบที่เคยเปิดแล้วแก้ได้แค่วันปิด เพราะผู้เล่นนับการันตีของรอบนั้นไปแล้ว  ดันนี้มีในเกมจริงไหม หน้าแอดมินเลือกจากรายชื่อในเกมให้
create or replace function public.indiz2_admin_soul_set(id bigint, soul text, start timestamptz, stop timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); b indiz2.souls; k text := $2; s timestamptz := case when $3 is not null then greatest($3, now()) end; n bigint;
begin
  lock table indiz2.souls in share row exclusive mode;
  if $1 is not null then
    select * into b from indiz2.souls x where x.id = $1; if b.id is null then perform indiz2.bad(404, 'ไม่พบรอบนี้'); end if;
    k := b.soul; if b.start <= now() then s := b.start; end if;
  end if;
  if coalesce(k, '') !~ '^s_[a-z0-9_]{1,30}$' then perform indiz2.bad(400, 'เลือกดันเจี้ยนก่อน'); end if;
  if s is null or $4 is null or not isfinite(s) or not isfinite($4) then perform indiz2.bad(400, 'ใส่วันเปิดและวันปิด'); end if;
  if $4 <= greatest(s, now()) then perform indiz2.bad(400, 'วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง'); end if;
  if $4 > s + interval '1 year' then perform indiz2.bad(400, 'เปิดได้ไม่เกิน 1 ปีต่อรอบ'); end if;
  if exists (select 1 from indiz2.souls x where x.id is distinct from $1 and x.start < $4 and x.stop > s) then perform indiz2.bad(409, 'ช่วงนี้มีดันพิเศษเปิดอยู่แล้ว เปิดได้ทีละดัน'); end if;
  if b.id is null then insert into indiz2.souls (soul, start, stop) values (k, s, $4) returning souls.id into n;
  else n := b.id; update indiz2.souls x set start = s, stop = $4, at = now() where x.id = n; end if;
  insert into indiz2.audit (who, act, data) values (a, case when b.id is null then 'soul_new' else 'soul_set' end, jsonb_build_object('soul', k, 'start', s, 'stop', $4)); return jsonb_build_object('id', n);
end $$;
-- เปิดอยู่ = ปิดทันที  ยังไม่เปิด = ลบทิ้ง
create or replace function public.indiz2_admin_soul_off(id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); b indiz2.souls;
begin
  lock table indiz2.souls in share row exclusive mode; select * into b from indiz2.souls x where x.id = $1; if b.id is null then perform indiz2.bad(404, 'ไม่พบรอบนี้'); end if;
  if b.start > now() then delete from indiz2.souls x where x.id = $1; elsif b.stop > now() then update indiz2.souls x set stop = now(), at = now() where x.id = $1; else perform indiz2.bad(409, 'รอบนี้ปิดไปแล้ว'); end if;
  insert into indiz2.audit (who, act, data) values (a, case when b.start > now() then 'soul_del' else 'soul_off' end, jsonb_build_object('soul', b.soul)); return '{"ok": true}'::jsonb;
end $$;

-- Supabase ให้สิทธิ์ฟังก์ชันใหม่ใน public กับ anon เอง จึงต้องถอนตรงๆ
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'indiz2\_admin\_%' loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
revoke all on all functions in schema indiz2 from public;
notify pgrst, 'reload schema';

-- ==================== friend.sql
-- ระบบเพื่อนของ Indiz Idle บน Supabase: ขอเป็นเพื่อน รับ ลบ และดูทีมลงด่านของเพื่อน (ใช้ยืมฮีโร่ตัวที่ 5 ในดันเจี้ยนพิเศษ)
-- วิธีใช้: รัน setup.sql และ arena.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- เจ้าของฮีโร่ไม่เสียอะไร สิทธิ์ยืมต่อวันคิดในเกม (DATA.souls)  ส่งได้เฉพาะชื่อ รูป ดาว เลเวล ด่าน และทีมลงด่าน ห้ามส่งอีเมลหรือรูน
-- code = รหัสเพื่อน ใช้แทนอีเมลทุกที่ รู้รหัสแล้วทำได้แค่ส่งคำขอ
create or replace function indiz2.new_code() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 8) $$;
alter table indiz2.members add column if not exists code text not null default indiz2.new_code();
create unique index if not exists members_code on indiz2.members (code);
create table if not exists indiz2.friends (
  a text not null references indiz2.members on delete cascade, b text not null references indiz2.members on delete cascade, -- a ขอ b
  ok boolean not null default false, at timestamptz not null default now(), primary key (a, b), check (a <> b));
create index if not exists friends_b on indiz2.friends (b);
alter table indiz2.friends enable row level security;

-- ผู้เล่นที่เป็นเพื่อนหรือถูกแนะนำได้ (ไม่นับคนถูกระงับ ถูกซ่อน และผู้เล่น AI)
create or replace function indiz2.friendly(m indiz2.members) returns boolean language sql immutable set search_path = '' as $$
  select m.save is not null and m.banned is null and not m.hidden and m.email not like '%@ai.indiz' $$;
create or replace function indiz2.friend_card(m indiz2.members) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', m.code, 'name', left(coalesce(m.save->>'name', ''), 16), 'icon', i.k, 'star', indiz2.num(m.save->'heroes'->i.k->'star'), 'kills', indiz2.num(m.save->'kills'), 'best', m.best, 'team', indiz2.stage_team(m.save))
    from (select left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as k) i $$;
create or replace function indiz2.friend_count(who text) returns bigint language sql stable set search_path = '' as $$
  select count(*) from indiz2.friends f where f.ok and (f.a = who or f.b = who) $$;
create or replace function indiz2.friend_list(who text) returns jsonb language sql stable set search_path = '' as $$
  with l as (select case when f.a = who then f.b else f.a end as e, f.ok, f.a = who as mine, f.at from indiz2.friends f where f.a = who or f.b = who),
  c as (select l.*, indiz2.friend_card(m) as card, m.seen from l join indiz2.members m on m.email = l.e where indiz2.friendly(m))
  select jsonb_build_object('code', (select m.code from indiz2.members m where m.email = who),
    'friends', (select coalesce(jsonb_agg(c.card order by c.seen desc), '[]'::jsonb) from c where c.ok),
    'asks', (select coalesce(jsonb_agg(c.card order by c.at), '[]'::jsonb) from c where not c.ok and not c.mine),
    'sent', (select coalesce(jsonb_agg(c.card order by c.at), '[]'::jsonb) from c where not c.ok and c.mine),
    'more', (select coalesce(jsonb_agg(indiz2.friend_card(q) order by q.seen desc), '[]'::jsonb) from (select m.* from indiz2.members m where m.email <> who and m.seen > now() - interval '7 days' and indiz2.friendly(m)
      and not exists (select 1 from l where l.e = m.email) order by m.seen desc limit 10) q)) $$;

create or replace function public.indiz2_friend(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1);
begin perform indiz2.limit_hits('friend:' || u.email, 120); return indiz2.friend_list(u.email); end $$;

-- รับคำขอที่ a ส่งมาหา me (ใช้ทั้งตอนกดรับ และตอนขอสวนทางกัน)
create or replace function indiz2.friend_join(a text, me text) returns void language plpgsql set search_path = '' as $$
begin
  if indiz2.friend_count(me) >= 30 then perform indiz2.bad(400, 'เพื่อนเต็ม 30 คนแล้ว'); end if;
  if indiz2.friend_count($1) >= 30 then perform indiz2.bad(400, 'เพื่อนของผู้เล่นคนนี้เต็มแล้ว'); end if;
  update indiz2.friends f set ok = true, at = now() where f.a = $1 and f.b = me and not f.ok;
  if not found then perform indiz2.bad(400, 'ไม่พบคำขอนี้แล้ว'); end if;
  delete from indiz2.friends f where f.a = me and f.b = $1;
end $$;

create or replace function public.indiz2_friend_ask(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); t indiz2.members; f indiz2.friends;
begin
  perform indiz2.limit_hits('friend_ask:' || u.email, 40);
  if u.save is null or u.hidden then perform indiz2.bad(400, 'บัญชีนี้ยังเพิ่มเพื่อนไม่ได้'); end if;
  select * into t from indiz2.members m where m.code = lower(btrim($2)) and indiz2.friendly(m);
  if t.email is null then perform indiz2.bad(400, 'ไม่พบรหัสเพื่อนนี้'); end if;
  if t.email = u.email then perform indiz2.bad(400, 'นี่คือรหัสของคุณเอง'); end if;
  select * into f from indiz2.friends x where (x.a = u.email and x.b = t.email) or (x.a = t.email and x.b = u.email) order by x.ok desc, (x.a = t.email) desc limit 1;
  if f.ok then perform indiz2.bad(400, 'เป็นเพื่อนกันอยู่แล้ว'); end if;
  if f.a = t.email then perform indiz2.friend_join(t.email, u.email); return indiz2.friend_list(u.email); end if; -- อีกฝ่ายขอมาก่อนแล้ว
  if f.a is not null then perform indiz2.bad(400, 'ส่งคำขอไปแล้ว รอเพื่อนกดรับ'); end if;
  if indiz2.friend_count(u.email) >= 30 then perform indiz2.bad(400, 'เพื่อนเต็ม 30 คนแล้ว'); end if;
  if (select count(*) from indiz2.friends x where x.a = u.email and not x.ok) >= 20 then perform indiz2.bad(400, 'มีคำขอที่รอตอบ 20 คนแล้ว'); end if;
  if (select count(*) from indiz2.friends x where x.b = t.email and not x.ok) >= 50 then perform indiz2.bad(400, 'ผู้เล่นคนนี้มีคำขอค้างอยู่มาก ลองใหม่ภายหลัง'); end if;
  insert into indiz2.friends (a, b) values (u.email, t.email) on conflict do nothing;
  return indiz2.friend_list(u.email);
end $$;

-- ok = true รับคำขอ, false = ปฏิเสธ ยกเลิกคำขอ หรือลบเพื่อน
create or replace function public.indiz2_friend_set(token text, code text, ok boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); t text;
begin
  perform indiz2.limit_hits('friend_set:' || u.email, 120);
  select m.email into t from indiz2.members m where m.code = lower(btrim($2));
  if t is null then perform indiz2.bad(400, 'ไม่พบผู้เล่นคนนี้'); end if;
  if $3 then perform indiz2.friend_join(t, u.email); else delete from indiz2.friends f where (f.a = u.email and f.b = t) or (f.a = t and f.b = u.email); end if;
  return indiz2.friend_list(u.email);
end $$;

-- ประลองกับเพื่อน: ทีมตั้งรับของเพื่อน (indiz2.arena_team ใน arena.sql) ไม่มีคะแนนและรางวัล จึงให้เครื่องผู้เล่นคิดผลเองได้ และไม่บันทึกอะไร
create or replace function public.indiz2_friend_duel(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); t indiz2.members;
begin
  perform indiz2.limit_hits('friend_duel:' || u.email, 120);
  select m.* into t from indiz2.members m join indiz2.friends f on f.ok and ((f.a = u.email and f.b = m.email) or (f.a = m.email and f.b = u.email)) where m.code = lower(btrim($2)) and indiz2.friendly(m);
  if t.email is null then perform indiz2.bad(400, 'ไม่ได้เป็นเพื่อนกันแล้ว'); end if;
  return jsonb_build_object('foe', indiz2.arena_team(t.save));
end $$;

revoke all on all functions in schema indiz2 from public;
revoke all on function public.indiz2_friend(text), public.indiz2_friend_ask(text, text), public.indiz2_friend_set(text, text, boolean), public.indiz2_friend_duel(text, text) from public, anon, authenticated;
grant execute on function public.indiz2_friend(text), public.indiz2_friend_ask(text, text), public.indiz2_friend_set(text, text, boolean), public.indiz2_friend_duel(text, text) to anon;
notify pgrst, 'reload schema';

-- ==================== code.sql
-- ไอเทมโค้ดของ Indiz Idle บน Supabase: แอดมินสร้างโค้ดในหน้าแอดมิน ผู้เล่นกรอกในเกม ของเข้ากล่องจดหมาย (indiz2.mail) ให้กดรับ
-- วิธีใช้: รัน setup.sql และ admin.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- grp = ชุดของโค้ดที่สร้างพร้อมกัน บัญชีหนึ่งใช้ได้ชุดละ 1 โค้ด  top = ใช้ได้กี่คน (0 = ไม่จำกัด)
create table if not exists indiz2.codes (
  code text primary key check (code ~ '^[A-Z0-9]{4,20}$'), grp text not null, ops jsonb not null, title text not null default '', note text not null default '',
  top int not null default 1, used int not null default 0, until timestamptz, off boolean not null default false, by text not null default '', at timestamptz not null default now());
create index if not exists codes_grp on indiz2.codes (grp);
create table if not exists indiz2.code_uses (
  grp text not null, email text not null references indiz2.members on delete cascade, code text not null references indiz2.codes on delete cascade, at timestamptz not null default now(), primary key (grp, email));
create index if not exists code_uses_code on indiz2.code_uses (code);
alter table indiz2.codes enable row level security; alter table indiz2.code_uses enable row level security;

-- ผู้เล่นกรอกโค้ด  โค้ดผิดคืน { error } แทนการยกเลิกรายการ เพื่อให้จำนวนครั้งที่ลองถูกนับจริง (กันเดาโค้ด)
create or replace function public.indiz2_code(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); c indiz2.codes; k text := upper(regexp_replace(coalesce($2, ''), '[\s-]', '', 'g'));
begin
  perform indiz2.limit_hits('code:' || u.email, 20);
  select * into c from indiz2.codes x where x.code = k for update;
  if c.code is null or c.off then return jsonb_build_object('error', 'ไม่พบโค้ดนี้ ตรวจตัวสะกดอีกครั้ง'); end if;
  -- ใช้โค้ดนี้สำเร็จแล้วแต่คำตอบหาย: ของยังรอในกล่อง ตอบว่าสำเร็จเหมือนเดิม ไม่ส่งของซ้ำ
  if exists (select 1 from indiz2.code_uses x where x.grp = c.grp and x.email = u.email and x.code = c.code) and exists (select 1 from indiz2.mail m where m.email = u.email and m.by = 'code:' || c.code and m.done is null and m.until > now()) then return '{"ok": true}'::jsonb; end if;
  if exists (select 1 from indiz2.code_uses x where x.grp = c.grp and x.email = u.email) then return jsonb_build_object('error', 'บัญชีนี้ใช้โค้ดของกิจกรรมนี้ไปแล้ว'); end if;
  if c.until <= now() then return jsonb_build_object('error', 'โค้ดนี้หมดเวลาแล้ว'); end if;
  if c.top > 0 and c.used >= c.top then return jsonb_build_object('error', 'โค้ดนี้มีคนใช้ครบแล้ว'); end if;
  insert into indiz2.code_uses (grp, email, code) values (c.grp, u.email, c.code); -- กดพร้อมกันสองครั้ง: ครั้งที่สองชน primary key ทั้งรายการถูกยกเลิก
  update indiz2.codes x set used = x.used + 1 where x.code = c.code;
  insert into indiz2.mail (email, ops, note, by, title, kind, until) values (u.email, c.ops, c.note, 'code:' || c.code, case when c.title = '' then 'ของจากไอเทมโค้ด' else c.title end, 'gift', now() + interval '30 days');
  return '{"ok": true}'::jsonb;
end $$;

-- สร้างโค้ด: code = ตั้งเอง (ได้โค้ดเดียว) ว่าง = สุ่มให้ n โค้ด  days = ใช้โค้ดได้กี่วัน (0 = ไม่หมดเวลา)  key = รหัสของการกดครั้งนั้น กดซ้ำได้ชุดเดิม
create or replace function public.indiz2_admin_code_new(ops jsonb, title text, note text, key text, code text, n int, top int, days int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); k text := upper(regexp_replace(coalesce($5, ''), '[\s-]', '', 'g')); e timestamptz; t text := left(btrim(coalesce($2, '')), 60); m text := left(btrim(coalesce($3, '')), 500); l jsonb;
begin
  if coalesce(length($4), 0) not between 8 and 80 then perform indiz2.bad(400, 'ไม่มีรหัสรายการ'); end if;
  select jsonb_agg(x.code order by x.code) into l from indiz2.codes x where x.grp = $4; if l is not null then return jsonb_build_object('codes', l, 'again', true); end if;
  perform indiz2.check_ops($1);
  if $1 ? 'set' or exists (select 1 from jsonb_each($1->'add') v where v.value::numeric <= 0) then perform indiz2.bad(400, 'โค้ดใช้ได้เฉพาะการเพิ่มของ'); end if;
  if coalesce($6, 0) not between 1 and 200 then perform indiz2.bad(400, 'สร้างได้ครั้งละ 1 ถึง 200 โค้ด'); end if;
  if coalesce($7, -1) not between 0 and 100000 then perform indiz2.bad(400, 'จำนวนคนต้องอยู่ระหว่าง 0 ถึง 100,000'); end if;
  if coalesce($8, -1) not between 0 and 365 then perform indiz2.bad(400, 'จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365'); end if;
  if $8 > 0 then e := now() + make_interval(days => $8); end if;
  if k <> '' then
    if k !~ '^[A-Z0-9]{4,20}$' then perform indiz2.bad(400, 'โค้ดต้องเป็นตัวอักษรอังกฤษหรือตัวเลข 4 ถึง 20 ตัว'); end if;
    if $6 <> 1 then perform indiz2.bad(400, 'ตั้งชื่อโค้ดเองได้ครั้งละ 1 โค้ด'); end if;
    insert into indiz2.codes (code, grp, ops, title, note, top, until, by) values (k, $4, $1, t, m, $7, e, a) on conflict do nothing;
    if not found then perform indiz2.bad(409, 'มีโค้ดชื่อนี้แล้ว'); end if;
  else
    -- 10 ตัวจาก 31 ตัวอักษร (ไม่มี I L O 0 1 ที่อ่านสับสน) สุ่มจาก gen_random_uuid ซึ่งเดาไม่ได้
    insert into indiz2.codes (code, grp, ops, title, note, top, until, by)
      select (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (('x' || substr(encode(sha256(convert_to(g.s || j, 'UTF8')), 'hex'), 1, 7))::bit(28)::int % 31), 1), '') from generate_series(1, 10) j), $4, $1, t, m, $7, e, a
        from (select gen_random_uuid()::text || gen_random_uuid()::text as s from generate_series(1, $6)) g;
  end if;
  select jsonb_agg(x.code order by x.code) into l from indiz2.codes x where x.grp = $4;
  insert into indiz2.audit (who, act, data) values (a, 'code_new', jsonb_build_object('ops', $1, 'title', t, 'note', m, 'kind', 'gift', 'code', l->>0, 'n', $6, 'top', $7, 'until', e));
  return jsonb_build_object('codes', l);
end $$;

-- รายการชุดโค้ดล่าสุด (หน้าละ 50 ชุด)
create or replace function public.indiz2_admin_codes(page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(to_jsonb(q) order by q.at desc, q.grp), '[]'::jsonb) from (
  select x.grp, min(x.code) as code, count(*) as n, max(x.top) as top, sum(x.used) as used, max(x.until) as until, bool_and(x.off) as off, max(x.title) as title, (array_agg(x.ops))[1] as ops, max(x.at) as at
    from indiz2.codes x group by x.grp order by max(x.at) desc, x.grp limit 50 offset 50 * greatest(coalesce($1, 0), 0)) q)); end $$;
-- โค้ดทั้งหมดในชุด และใครใช้ไปแล้ว (200 คนล่าสุด)
create or replace function public.indiz2_admin_code_see(grp text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object(
  'codes', (select coalesce(jsonb_agg(jsonb_build_object('code', x.code, 'used', x.used, 'top', x.top) order by x.code), '[]'::jsonb) from indiz2.codes x where x.grp = $1),
  'uses', (select coalesce(jsonb_agg(to_jsonb(q) order by q.at desc), '[]'::jsonb) from (select y.email, y.code, y.at, left(coalesce(m.save->>'name', ''), 16) as name from indiz2.code_uses y join indiz2.members m on m.email = y.email where y.grp = $1 order by y.at desc limit 200) q)); end $$;
-- ปิดหรือเปิดใช้ทั้งชุด คนที่ใช้ไปแล้วไม่ถูกเรียกของคืน
create or replace function public.indiz2_admin_code_off(grp text, off boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz2.admin(); c text;
begin
  update indiz2.codes x set off = coalesce($2, true) where x.grp = $1; if not found then perform indiz2.bad(404, 'ไม่พบโค้ดนี้'); end if;
  select min(x.code) into c from indiz2.codes x where x.grp = $1;
  insert into indiz2.audit (who, act, data) values (a, case when coalesce($2, true) then 'code_off' else 'code_on' end, jsonb_build_object('code', c)); return '{"ok": true}'::jsonb;
end $$;

revoke all on all functions in schema indiz2 from public;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'indiz2\_admin\_code%' loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
revoke all on function public.indiz2_code(text, text) from public, anon, authenticated;
grant execute on function public.indiz2_code(text, text) to anon;
notify pgrst, 'reload schema';

-- ==================== gacha.sql
-- กาชาบนเซิร์ฟเวอร์ (ผู้ใช้ให้ทำ 2027-01-01 แผนอยู่ใน ROADMAP.md หัวข้อ 20)  รันหลัง setup.sql admin.sql (รันซ้ำได้)
-- สมุดการสุ่ม: ทุกครั้งที่สุ่ม เซิร์ฟเวอร์เขียน 1 แถว  เซฟจำว่าใส่ผลถึงแถวไหนแล้วที่ save.roll  เซฟที่ตามหลังสมุดไม่ถูกเก็บ (409) เกมต้องมาเอาแถวที่ขาดไปใส่ก่อน จึงย้อนเซฟมาสุ่มใหม่ไม่ได้
-- การสุ่มคิดที่ Edge Function `gacha` (supabase/functions/gacha/) ซึ่งเรียก _roll_open แล้ว _roll_end ด้วย service_role เท่านั้น ห้ามเปิดให้ anon
-- สวิตช์ (ไม่ต้องขึ้นเว็บ):  insert into indiz2.conf values ('roll', 1) on conflict (k) do update set v = excluded.v;
--   0 = ปิด สุ่มในเครื่องแบบเดิม   1 = เซิร์ฟเวอร์สุ่ม แต่ยังรับเซฟจากเกมรุ่นเก่าที่สุ่มในเครื่อง   2 = บังคับ จำนวนสุ่มในเซฟเกินสมุดแล้วหลุดจากบัญชี เข้าใหม่ได้เซฟในบัญชี
-- เคยเปิดแล้วปิดกลับเป็น 0: คนที่สุ่มระหว่างปิดจะมีจำนวนสุ่มเกินสมุด ก่อนเปิดใหม่ต้องรัน  select indiz2.roll_sync();
create table if not exists indiz2.rolls (
  email text not null references indiz2.members on delete cascade, n int not null, key uuid not null, kind text not null check (kind in ('pull', 'box', 'mile', 'new')),
  arg jsonb not null default '{}', out jsonb not null default '{}', st jsonb not null, at timestamptz not null default now(), primary key (email, n), unique (email, key));
-- สถานะที่เซิร์ฟเวอร์ถือเอง: st = { pulls, pity, ssr, mile, free: วันที่ใช้สุ่มฟรีล่าสุด, have: ฮีโร่ที่เคยมี }  ตัวนับการันตีห้ามอ่านจากเซฟ
create table if not exists indiz2.roll_state (email text primary key references indiz2.members on delete cascade, seq int not null default 0, st jsonb not null);
alter table indiz2.rolls enable row level security;
alter table indiz2.roll_state enable row level security;

create or replace function indiz2.roll_of(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('pulls', indiz2.num(s->'pulls'), 'pity', indiz2.num(s->'pity'), 'ssr', indiz2.num(s->'ssr'), 'mile', case when jsonb_typeof(s->'mile') = 'object' then s->'mile' else '{}'::jsonb end, 'free', left(coalesce(s->>'freeDay', ''), 10), 'have', '[]'::jsonb) $$;
-- สถานะของผู้เล่น (ล็อกแถว) ยังไม่มี = เริ่มจากเซฟที่อยู่ในบัญชี ตัวนับการันตีจึงไม่หาย
create or replace function indiz2.roll_row(who text) returns indiz2.roll_state language plpgsql set search_path = '' as $$
declare r indiz2.roll_state;
begin
  insert into indiz2.roll_state (email, st) select m.email, indiz2.roll_of(m.save) from indiz2.members m where m.email = who on conflict do nothing;
  select * into r from indiz2.roll_state x where x.email = who for update; return r;
end $$;
create or replace function indiz2.roll_json(r indiz2.rolls) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('n', r.n, 'kind', r.kind, 'arg', r.arg, 'out', r.out, 'st', r.st - 'have', 'at', floor(extract(epoch from r.at) * 1000)) $$;

-- เรียกจาก indiz2_save ก่อนเก็บเซฟ เมื่อเปิดสวิตช์
create or replace function indiz2.roll_check(who text, s jsonb) returns void language plpgsql set search_path = '' as $$
declare r indiz2.roll_state := indiz2.roll_row(who); k numeric := indiz2.num(s->'roll'); more boolean; first boolean; lv int;
begin
  if k < r.seq then perform indiz2.bad(409, 'มีผลอัญเชิญที่ยังไม่เข้าเซฟ'); end if;
  select m.save is null into first from indiz2.members m where m.email = who; select c.v into lv from indiz2.conf c where c.k = 'roll';
  if r.seq = 0 and k = 0 and (first or lv = 1) then update indiz2.roll_state x set st = indiz2.roll_of(s) || jsonb_build_object('have', r.st->'have') where x.email = who; return; end if; -- ยังไม่เคยสุ่มบนเซิร์ฟเวอร์: เดินตามเซฟ
  if k > r.seq or indiz2.num(s->'pulls') > indiz2.num(r.st->'pulls') then perform indiz2.bad(401, 'เซฟนี้ไม่ตรงกับบัญชี'); end if;
  -- ภารกิจตู้ที่เซฟบอกว่ารับแล้ว (เกมรุ่นเก่าเคยแจกในเครื่องตอนต่อเซิร์ฟเวอร์ไม่ได้): จดว่ารับแล้วด้วย จะได้รับซ้ำไม่ได้  เพิ่มได้อย่างเดียว ลดไม่ได้
  if exists (select 1 from jsonb_each(r.st->'mile') q where indiz2.num(s->'mile'->q.key->'got') > indiz2.num(q.value->'got')) then
    update indiz2.roll_state x set st = jsonb_set(r.st, '{mile}', (select jsonb_object_agg(q.key, q.value || jsonb_build_object('got', least(99, greatest(indiz2.num(q.value->'got'), indiz2.num(s->'mile'->q.key->'got'))))) from jsonb_each(r.st->'mile') q)) where x.email = who; end if;
end $$;
-- ตั้งสถานะใหม่จากเซฟในบัญชี ใช้หลังปิดสวิตช์ไประยะหนึ่ง  แถวในสมุดไม่หาย
create or replace function indiz2.roll_sync() returns int language plpgsql set search_path = '' as $$
declare n int; begin
  update indiz2.roll_state x set st = indiz2.roll_of(m.save) || jsonb_build_object('have', x.st->'have') from indiz2.members m where m.email = x.email and m.save is not null and indiz2.num(m.save->'pulls') > indiz2.num(x.st->'pulls'); get diagnostics n = row_count; return n; end $$;

-- ---------- เรียกจาก Edge Function
-- key = รหัสที่เกมสุ่มมา 1 ครั้งต่อการกด ส่งซ้ำได้ผลเดิม ไม่เสียเพชรซ้ำ
create or replace function public.indiz2_roll_open(token text, key uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); r indiz2.roll_state; w indiz2.rolls;
begin
  perform indiz2.limit_hits('roll:' || u.email, 300); if $2 is null then perform indiz2.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  select * into w from indiz2.rolls x where x.email = u.email and x.key = $2; if w.n is not null then return jsonb_build_object('done', indiz2.roll_json(w)); end if;
  if coalesce((select c.v from indiz2.conf c where c.k = 'roll'), 0) = 0 then perform indiz2.bad(409, 'ระบบอัญเชิญปิดปรับปรุงชั่วคราว'); end if;
  r := indiz2.roll_row(u.email); return jsonb_build_object('seq', r.seq, 'st', r.st, 'save', case when indiz2.num(u.save->'era') >= indiz2.era() then u.save end, 'now', floor(extract(epoch from now()) * 1000), 'banners', indiz2.banner_list());
end $$;
create or replace function public.indiz2_roll_end(token text, key uuid, seq int, kind text, arg jsonb, out_ jsonb, st jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); r indiz2.roll_state; w indiz2.rolls;
begin
  r := indiz2.roll_row(u.email); select * into w from indiz2.rolls x where x.email = u.email and x.key = $2; if w.n is not null then return indiz2.roll_json(w); end if;
  if r.seq <> $3 then perform indiz2.bad(409, 'กำลังอัญเชิญอยู่ ลองใหม่อีกครั้ง'); end if;
  insert into indiz2.rolls (email, n, key, kind, arg, out, st) values (u.email, r.seq + 1, $2, $4, $5, $6, $7) returning * into w;
  update indiz2.roll_state x set seq = w.n, st = $7 where x.email = u.email; return indiz2.roll_json(w);
end $$;

-- ---------- เรียกจากเกม
-- แถวหลังเลข after  เคยเริ่มเกมใหม่แล้ว = เริ่มจากแถวนั้น ของก่อนหน้าไม่ตามมา
create or replace function public.indiz2_rolls(token text, after int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); f int;
begin
  perform indiz2.limit_hits('rolls:' || u.email, 60); select greatest(coalesce($2, 0), coalesce(max(x.n), 0) - 1) into f from indiz2.rolls x where x.email = u.email and x.kind = 'new';
  return jsonb_build_object('list', (select coalesce(jsonb_agg(indiz2.roll_json(q) order by q.n), '[]'::jsonb) from (select * from indiz2.rolls x where x.email = u.email and x.n > f order by x.n limit 300) q));
end $$;
-- เริ่มเกมใหม่: เก็บเซฟเดิมเป็นเซฟสำรอง ตัวนับเริ่มจากศูนย์  เซฟเก่าส่งกลับมาไม่ได้เพราะจำนวนสุ่มเกินสมุด
create or replace function public.indiz2_roll_new(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz2.members := indiz2.auth($1); r indiz2.roll_state;
begin
  perform indiz2.limit_hits('rollnew:' || u.email, 10); if coalesce((select c.v from indiz2.conf c where c.k = 'roll'), 0) = 0 and not exists (select 1 from indiz2.roll_state x where x.email = u.email) then return '{"n": 0}'::jsonb; end if; -- ปิดสวิตช์อยู่แต่มีสมุดแล้ว: ต้องจดว่าเริ่มใหม่ ไม่งั้นเปิดสวิตช์กลับแล้วเกมใหม่ได้ผลสุ่มของเกมเก่า
  r := indiz2.roll_row(u.email); perform indiz2.backup(u.email);
  insert into indiz2.rolls (email, n, key, kind, st) values (u.email, r.seq + 1, gen_random_uuid(), 'new', indiz2.roll_of('{}'::jsonb));
  update indiz2.roll_state x set seq = r.seq + 1, st = indiz2.roll_of('{}'::jsonb) where x.email = u.email; update indiz2.members m set save = null, best = 0 where m.email = u.email;
  return jsonb_build_object('n', r.seq + 1);
end $$;

-- ---------- หน้าแอดมิน: ประวัติการสุ่ม 200 ครั้งล่าสุด
create or replace function public.indiz2_admin_rolls(email text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz2.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('n', q.n, 'kind', q.kind, 'arg', q.arg, 'out', q.out, 'st', q.st - 'have' - 'mile', 'at', q.at) order by q.n desc), '[]'::jsonb) from (select * from indiz2.rolls x where x.email = $1 order by x.n desc limit 200) q)); end $$;

revoke all on all functions in schema indiz2 from public;
revoke all on function public.indiz2_roll_open(text, uuid), public.indiz2_roll_end(text, uuid, int, text, jsonb, jsonb, jsonb), public.indiz2_rolls(text, int), public.indiz2_roll_new(text), public.indiz2_admin_rolls(text) from public, anon, authenticated;
grant execute on function public.indiz2_roll_open(text, uuid), public.indiz2_roll_end(text, uuid, int, text, jsonb, jsonb, jsonb) to service_role;
grant execute on function public.indiz2_rolls(text, int), public.indiz2_roll_new(text) to anon;
grant execute on function public.indiz2_admin_rolls(text) to authenticated;
notify pgrst, 'reload schema';
