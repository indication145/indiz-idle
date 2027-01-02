-- ระบบสมาชิก CBT ของ Indiz Idle บน Supabase (เข้าด้วย Google ผ่าน Supabase Auth)
-- ก่อนใช้: เปิด Google ที่ Authentication > Sign In / Providers และใส่ที่อยู่เกมที่ Authentication > URL Configuration > Redirect URLs
-- วิธีใช้: Supabase > SQL Editor > วางทั้งไฟล์ > Run  (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตารางอยู่ใน schema indiz ซึ่งเว็บมองไม่เห็น เว็บเรียกได้แค่ 6 ฟังก์ชัน indiz_* ด้านล่าง (อารีน่าอยู่ใน arena.sql)
create schema if not exists indiz;
revoke all on schema indiz from public;

create table if not exists indiz.members (
  email text primary key, token text unique, save jsonb, best int not null default 0,
  created timestamptz not null default now(), seen timestamptz not null default now());
create table if not exists indiz.backups (
  id bigint generated always as identity primary key,
  email text not null references indiz.members on delete cascade, save jsonb not null, at timestamptz not null default now());
create index if not exists members_best on indiz.members (best, seen);
create index if not exists backups_email on indiz.backups (email, id);
alter table indiz.backups add column if not exists day date;                           -- เซฟสำรองรายวัน (null = แบบหมุนเวียน 5 ชุด)
create unique index if not exists backups_day on indiz.backups (email, day);
alter table indiz.members add column if not exists banned text;                         -- เหตุผลที่ระงับ (null = ปกติ)
alter table indiz.members add column if not exists hidden boolean not null default false; -- ไม่ขึ้นบนแผนที่และตารางอันดับ
alter table indiz.members add column if not exists days int not null default 0;         -- เล่นจริงมากี่วัน (นับใน indiz.daily วันตามเวลาไทย)
alter table indiz.members add column if not exists last_day date;                      -- วันล่าสุดที่นับ days ไปแล้ว
-- คนที่เล่นก่อนมีตัวนับ: นับจากวันที่สมัคร วันที่เล่นล่าสุด และวันที่มีเซฟสำรองรายวัน (ทำครั้งเดียวต่อคน)
update indiz.members m set last_day = (m.seen at time zone 'Asia/Bangkok')::date, days = (select count(distinct d) from (select (m.created at time zone 'Asia/Bangkok')::date as d union all select (m.seen at time zone 'Asia/Bangkok')::date union all select b.day from indiz.backups b where b.email = m.email and b.day is not null) x)
  where m.last_day is null and m.save is not null;
-- จดหมายและการแก้ค่าจากแอดมิน: ส่งไปกับคำตอบของ indiz_save  การแก้ค่า (kind = fix) เกมทำทันที ที่เหลือรอผู้เล่นกดรับในกล่องจดหมาย ทำแล้วเกมใส่เลข id ลง save.mail  เซฟรอบถัดไปมีเลขนั้น = รับแล้ว (done)
create table if not exists indiz.mail (
  id bigint generated always as identity primary key, email text not null references indiz.members on delete cascade,
  ops jsonb not null, note text not null default '', by text not null default '', at timestamptz not null default now(), done timestamptz);
alter table indiz.mail add column if not exists title text not null default '';
alter table indiz.mail add column if not exists kind text not null default 'gift'; -- gift thanks sorry info หรือ fix = แก้ค่า
alter table indiz.mail add column if not exists until timestamptz;                -- หมดเวลารับ (null = ไม่หมด)
create index if not exists mail_email on indiz.mail (email, id);
alter table indiz.mail enable row level security;
-- ประกาศ SSR: คนที่สุ่ม 10 ครั้งได้ SSR หลายตัว ส่งให้ผู้เล่นอื่นพร้อมคำตอบของ indiz_save เก็บ 1 วัน  pulls = จำนวนครั้งที่สุ่มตอนนั้น กันประกาศซ้ำ
create table if not exists indiz.shout (
  id bigint generated always as identity primary key, email text not null references indiz.members on delete cascade,
  heroes jsonb not null, pulls bigint not null, at timestamptz not null default now(), unique (email, pulls));
alter table indiz.shout add column if not exists star int not null default 0;          -- 0 = ประกาศ SSR, 10 = แดง 1, 15 = แดง 6 (เลขดาวแบบ h.star)  แถวดาวใช้ pulls = -star
alter table indiz.members add column if not exists red int not null default 0;         -- ดาวแดงสูงสุดที่นับไปแล้ว (0, 10, 15) ประกาศได้ขั้นละครั้งต่อบัญชี
alter table indiz.shout enable row level security;
-- เครื่องที่เคยเข้าด้วย Google (ผู้ใช้ให้ทำ 2027-01-02): สลับกลับมาเล่นได้ด้วยปุ่มเดียวผ่าน indiz_resume  เก็บเฉพาะแฮชของกุญแจ  at = ใช้ล่าสุด ส่วนเครื่องที่เล่นอยู่ (members.device) ดูจาก members.seen
create table if not exists indiz.devices (k text primary key, email text not null references indiz.members on delete cascade, at timestamptz not null default now());
create index if not exists devices_email on indiz.devices (email, at);
alter table indiz.devices enable row level security;
alter table indiz.members add column if not exists device text;
create table if not exists indiz.hits (k text primary key, n int not null, until timestamptz not null);
-- สวิตช์ของระบบ: roll = กาชาบนเซิร์ฟเวอร์ 0 1 2 (ความหมายอยู่ใน gacha.sql)
create table if not exists indiz.conf (k text primary key, v int not null);
alter table indiz.conf enable row level security;
-- ตารางอันดับที่จำไว้ใช้ร่วมกันทุกคน (indiz.board)  v มีอีเมลอยู่ข้างใน ห้ามส่งออกไปตรงๆ
create table if not exists indiz.boards (k text primary key, v jsonb not null, at timestamptz not null);
alter table indiz.boards enable row level security;
-- เลขรอบของเซฟ (conf k = 'era' ไม่มี = 0): ล้างเซฟทั้งเซิร์ฟเวอร์ให้เพิ่มทีละ 1  เซฟที่เลขรอบ (save.era) ต่ำกว่านี้ไม่ถูกเก็บ (410) และไม่ส่งกลับตอนเข้าบัญชี เซฟรอบเก่าที่ค้างในเครื่องหรือแท็บจึงกลับมาไม่ได้  ห้ามลดเลข
create or replace function indiz.era() returns int language sql stable set search_path = '' as $$ select coalesce((select c.v from indiz.conf c where c.k = 'era'), 0) $$;
alter table indiz.members enable row level security;
alter table indiz.backups enable row level security;
alter table indiz.hits enable row level security;

-- แจ้งข้อผิดพลาด: รหัส PT4xx กลายเป็นสถานะ HTTP 4xx
create or replace function indiz.bad(code int, msg text) returns void language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'PT' || code, message = msg; end $$;

-- กันกดรัว: ไม่เกิน top ครั้งต่อ 10 นาที
create or replace function indiz.limit_hits(key text, top int) returns void language plpgsql set search_path = '' as $$
declare c int;
begin
  delete from indiz.hits where until < now() - interval '1 hour';
  insert into indiz.hits as h values (key, 1, now() + interval '10 minutes')
    on conflict (k) do update set n = case when h.until < now() then 1 else h.n + 1 end, until = case when h.until < now() then now() + interval '10 minutes' else h.until end
    returning n into c;
  if c > top then perform indiz.bad(429, 'ลองบ่อยเกินไป รอสักครู่'); end if;
end $$;

-- เก็บเซฟปัจจุบันเป็นเซฟสำรอง (หมุนเวียนไม่เกิน 5 ชุดต่อคน ไม่แตะเซฟรายวัน)
create or replace function indiz.backup(who text) returns void language plpgsql set search_path = '' as $$
begin
  insert into indiz.backups (email, save) select m.email, m.save from indiz.members m where m.email = who and m.save is not null
    and m.save is distinct from (select b.save from indiz.backups b where b.email = who order by b.id desc limit 1);
  delete from indiz.backups where email = who and day is null and id not in (select b.id from indiz.backups b where b.email = who and b.day is null order by b.id desc limit 5);
end $$;
-- เซฟสำรองรายวัน: ก่อนเซฟแรกของวัน (เวลาไทย) เก็บของเดิมไว้ 1 ชุด เก็บ 7 วันล่าสุดที่มีการเล่น  คนที่รู้อีเมลจึงดันทิ้งในวันเดียวไม่ได้
create or replace function indiz.daily(who text) returns void language plpgsql set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Bangkok')::date;
begin
  update indiz.members m set days = m.days + 1, last_day = d where m.email = who and m.last_day is distinct from d; -- จำนวนวันที่เล่นจริง ดูในหน้าแอดมิน
  if exists (select 1 from indiz.backups b where b.email = who and b.day = d) then return; end if;
  insert into indiz.backups (email, save, day) select m.email, m.save, d from indiz.members m where m.email = who and m.save is not null on conflict do nothing;
  delete from indiz.backups where email = who and day is not null and id not in (select b.id from indiz.backups b where b.email = who and b.day is not null order by b.day desc limit 7);
end $$;

-- หาบัญชีจาก token (เก็บเฉพาะแฮช มีได้ทีละเครื่อง)
create or replace function indiz.auth(token text) returns indiz.members language plpgsql set search_path = '' as $$
declare u indiz.members;
begin
  select * into u from indiz.members m where m.token = encode(sha256(convert_to($1, 'UTF8')), 'hex') for no key update; -- no key: ตารางอื่นอ้างถึงบัญชีนี้ได้โดยไม่ต้องรอ กันล็อกชนกัน
  if u.email is null then perform indiz.bad(401, 'บัญชีนี้ถูกเปิดที่เครื่องอื่น'); end if;
  if u.banned is not null then perform indiz.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  return u;
end $$;

-- ---------- ฟังก์ชันที่เว็บเรียกได้
-- now = เวลาเซิร์ฟเวอร์ (มิลลิวินาที) เกมใช้แทนนาฬิกาเครื่อง
-- ตู้เรทอัพ (ผู้ใช้ให้ทำ 2027-01-02) ตั้งจากหน้าแอดมิน แท็บตู้ (ฟังก์ชันอยู่ใน admin.sql)  ssr = SSR ที่ออกในตู้ ตัวแรกคือ up  stop ว่าง = ไม่มีวันปิด  ตู้ที่เคยเปิดแล้วห้ามลบ เพราะผู้เล่นมีภารกิจตู้ผูกกับ id
do $$ begin
  if to_regclass('indiz.banners') is null then
    create table indiz.banners (id text primary key check (id ~ '^up_[a-z0-9_]{1,40}$'), name text not null, en text not null default '', up text not null, ssr text[] not null, start timestamptz not null, stop timestamptz, at timestamptz not null default now(), check (stop is null or stop >= start));
    insert into indiz.banners (id, name, en, up, ssr, start) values ('up_artemis', 'เทพีล่าจันทร์', 'Moon Huntress', 'artemis', '{artemis,orion,selene,lycaon,suriyan}', '2026-12-27 23:00+07'), ('up_achilles', 'วีรบุรุษแห่งทรอย', 'Hero of Troy', 'achilles', '{achilles,tharawadi,suriyan,orion,selene}', '2026-12-27 23:01+07');
  end if;
end $$;
alter table indiz.banners enable row level security;
-- ที่ส่งให้เกม: ตู้ที่เปิดแล้ว (รวมที่ปิดไปแล้ว ไว้รับรางวัลภารกิจที่ค้าง) และตู้ที่จะเปิดใน 1 วัน  ตู้ที่ไกลกว่านั้นไม่ส่ง ผู้เล่นจะได้ไม่รู้ล่วงหน้า
create or replace function indiz.banner_json(b indiz.banners) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'name', b.name, 'en', b.en, 'up', b.up, 'ssr', to_jsonb(b.ssr), 'start', floor(extract(epoch from b.start) * 1000), 'stop', floor(extract(epoch from b.stop) * 1000)) $$;
create or replace function indiz.banner_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(indiz.banner_json(b) order by b.start, b.id), '[]'::jsonb) from indiz.banners b where b.start < now() + interval '1 day' $$;
-- ดันเจี้ยนพิเศษ (ผู้ใช้ให้ทำ 2027-01-02) รอบเปิดตั้งจากหน้าแอดมิน แท็บดันพิเศษ  soul = id ใน DATA.souls.list ของ core.js (บอส รางวัล บุกยึดอยู่ในโค้ด)  เปิดได้ทีละดัน เพราะเซฟจำความคืบหน้าได้รอบเดียว
do $$ begin
  if to_regclass('indiz.souls') is null then
    create table indiz.souls (id bigint generated always as identity primary key, soul text not null check (soul ~ '^s_[a-z0-9_]{1,30}$'), start timestamptz not null, stop timestamptz not null, at timestamptz not null default now(), check (stop >= start));
    insert into indiz.souls (soul, start, stop) values ('s_circe', '2026-12-26 23:00+07', '2027-01-15 23:00+07');
  end if;
end $$;
alter table indiz.souls enable row level security;
-- ที่ส่งให้เกม: รอบที่เปิดแล้ว (รวมที่เพิ่งปิด ไว้ให้ไฟต์ที่ค้างจบได้) และรอบที่จะเปิดใน 1 วัน  ไกลกว่านั้นไม่ส่ง
create or replace function indiz.soul_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.soul, 'start', floor(extract(epoch from x.start) * 1000), 'stop', floor(extract(epoch from x.stop) * 1000)) order by x.start, x.id), '[]'::jsonb) from indiz.souls x where x.start < now() + interval '1 day' and x.stop > now() - interval '60 days' and x.stop > x.start $$;
create or replace function public.indiz_config() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('open', true, 'roll', coalesce((select c.v from indiz.conf c where c.k = 'roll'), 0), 'era', indiz.era(), 'banners', indiz.banner_list(), 'souls', indiz.soul_list(), 'now', floor(extract(epoch from now()) * 1000)) $$;

-- เลิกใช้การเข้าด้วยอีเมลเปล่า: ลบฟังก์ชันเก่าและให้ทุกคนเข้าใหม่ (ทำครั้งเดียว รันซ้ำไม่หลุดอีก)
do $$ begin if to_regprocedure('public.indiz_join(text)') is not null then update indiz.members set token = null; drop function public.indiz_join(text); end if; end $$;
-- Gmail ไม่สนจุดและส่วนหลัง + จึงหาบัญชีเดิมที่พิมพ์ไม่เหมือนกันให้เจอ
create or replace function indiz.mailbox(e text) returns text language sql immutable set search_path = '' as $$
  select case when split_part(e, '@', 2) in ('gmail.com', 'googlemail.com') then replace(split_part(split_part(e, '@', 1), '+', 1), '.', '') || '@gmail.com' else e end $$;
-- เครื่องที่ไม่ได้เล่นเกินกี่วันถูกลืมเอง (conf k = 'keep' ไม่มี = 7 วัน ผู้ใช้กำหนด 2027-01-02)
create or replace function indiz.keep_days() returns interval language sql stable set search_path = '' as $$ select make_interval(days => coalesce((select c.v from indiz.conf c where c.k = 'keep'), 7)) $$;
-- เปิดบัญชี who ที่เครื่อง dev (แฮชของกุญแจเครื่อง): ออก token ใหม่ เครื่องเดิมหลุด  จำได้ไม่เกิน 8 เครื่องต่อบัญชี
create or replace function indiz.enter(who text, dev text) returns jsonb language plpgsql set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); u indiz.members;
begin
  select * into u from indiz.members m where m.email = who for no key update;
  if u.banned is not null then perform indiz.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  perform indiz.backup(who);
  update indiz.devices d set at = greatest(d.at, u.seen) where d.k = u.device and d.email = who; -- เครื่องที่กำลังจะหลุด: นับวันจากที่เล่นล่าสุด
  insert into indiz.devices (k, email) values (dev, who) on conflict (k) do update set at = now();
  delete from indiz.devices d where d.email = who and (d.at < now() - indiz.keep_days() or d.k not in (select x.k from indiz.devices x where x.email = who order by x.at desc, x.k = dev desc limit 8));
  update indiz.members m set token = encode(sha256(convert_to(t, 'UTF8')), 'hex'), device = dev, seen = now() where m.email = who returning * into u;
  return jsonb_build_object('email', who, 'token', t, 'save', case when indiz.num(u.save->'era') >= indiz.era() then u.save end, 'era', indiz.era(), 'now', floor(extract(epoch from now()) * 1000));
end $$;
-- เรียกด้วยสิทธิ์ที่เพิ่งเข้าจาก Google: เชื่อเฉพาะอีเมลที่ Google ยืนยันแล้ว ไม่รับอีเมลจากเกม
create or replace function public.indiz_login() returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text; old text; d text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); u indiz.members; fresh boolean;
begin
  select lower(btrim(i.identity_data->>'email')) into who from auth.identities i where i.user_id = auth.uid() and i.provider = 'google' and i.identity_data->>'email_verified' = 'true' order by i.last_sign_in_at desc nulls last limit 1;
  if who is null or who = '' then perform indiz.bad(403, 'ต้องเข้าด้วยบัญชี Google'); end if;
  if not exists (select 1 from indiz.members m where m.email = who) then
    select m.email into old from indiz.members m where indiz.mailbox(m.email) = indiz.mailbox(who) order by m.best desc, m.created limit 1; who := coalesce(old, who);
  end if;
  perform indiz.limit_hits('mail:' || who, 20);
  select * into u from indiz.members m where m.email = who; if u.banned is not null then perform indiz.bad(403, 'บัญชีนี้ถูกระงับ: ' || u.banned); end if;
  insert into indiz.members (email) values (who) on conflict do nothing; fresh := found;
  return indiz.enter(who, encode(sha256(convert_to(d, 'UTF8')), 'hex')) || jsonb_build_object('isNew', fresh, 'dev', d); -- dev = กุญแจของเครื่องนี้ เกมเก็บไว้ในเบราว์เซอร์
end $$;
-- กลับมาเล่นที่เครื่องที่เคยเข้าแล้ว ไม่ต้องผ่าน Google  กุญแจใช้ไม่ได้ (ออกจากบัญชี ไม่ได้เล่นนาน หรือถูกลืม) = 401
create or replace function public.indiz_resume(dev text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce($1, ''), 'UTF8')), 'hex'); who text;
begin
  select d.email into who from indiz.devices d join indiz.members m on m.email = d.email
    where d.k = h and greatest(d.at, case when m.device = h then m.seen end) >= now() - indiz.keep_days();
  if who is null then perform indiz.bad(401, 'เครื่องนี้ต้องเข้าด้วย Google อีกครั้ง'); end if;
  perform indiz.limit_hits('back:' || who, 40);
  return indiz.enter(who, h) || '{"isNew": false}'::jsonb;
end $$;
-- ลืมเครื่อง: others = false ลืมเครื่องนี้ (ตอนออกจากบัญชี), true ลืมเครื่องอื่นทั้งหมดของบัญชี
create or replace function public.indiz_forget(dev text, others boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce($1, ''), 'UTF8')), 'hex'); who text; n int := 0;
begin
  select d.email into who from indiz.devices d where d.k = h;
  if who is not null then delete from indiz.devices d where d.email = who and (d.k = h) is distinct from coalesce($2, false); get diagnostics n = row_count; end if;
  return jsonb_build_object('ok', who is not null, 'n', n);
end $$;

-- ประกาศฮีโร่ตัวแรกของบัญชีที่ถึงแดง 1 (h.star 10) และแดง 6 (15): เทียบเซฟเก่ากับเซฟใหม่ ข้ามไปแดง 6 เลยประกาศแค่แดง 6
-- เซฟเดิมถึงขั้นนั้นอยู่แล้ว หรือยังไม่เคยมีเซฟ = นับไว้เงียบๆ (คนที่ทำได้ก่อนมีระบบนี้)  คืน id ประกาศ หรือ null
create or replace function indiz.red_star(u indiz.members, s jsonb) returns bigint language plpgsql set search_path = '' as $$
declare h text; top int; old bigint; n bigint;
begin
  select e.key, case when indiz.num(e.value->'star') >= 15 then 15 else 10 end into h, top from jsonb_each(s->'heroes') e
    where e.key ~ '^[a-z]{2,20}$' and indiz.num(e.value->'star') >= 10 order by indiz.num(e.value->'star') desc, indiz.num(e.value->'lv') desc, e.key limit 1;
  if h is null or top <= u.red then return null; end if;
  update indiz.members m set red = top where m.email = u.email;
  select coalesce(max(indiz.num(e.value->'star')), 0) into old from jsonb_each(case when jsonb_typeof(u.save->'heroes') = 'object' then u.save->'heroes' else '{}'::jsonb end) e;
  if u.save is null or old >= top then return null; end if;
  delete from indiz.shout x where x.at < now() - interval '1 day';
  insert into indiz.shout (email, heroes, pulls, star) values (u.email, jsonb_build_array(h), -top, top) on conflict do nothing returning id into n;
  return n;
end $$;

-- ตรวจแค่โครงสร้างกับขนาด  ค่าข้างในเกมล้างด้วย Core.cleanSave ก่อนใช้เสมอ
create or replace function public.indiz_save(token text, save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); s jsonb := $2; b int; mine bigint; lv int := coalesce((select c.v from indiz.conf c where c.k = 'roll'), 0);
begin
  perform indiz.limit_hits('save:' || u.email, 200);
  if jsonb_typeof(s) is distinct from 'object' or s->>'v' is distinct from '1' or jsonb_typeof(s->'heroes') is distinct from 'object' or s->'heroes' = '{}'::jsonb
    or coalesce(s->>'best', '') !~ '^[1-9][0-9]{0,5}$' then perform indiz.bad(400, 'เซฟไม่ถูกต้อง'); end if;
  if length(s::text) > 300000 then perform indiz.bad(413, 'ข้อมูลใหญ่เกินไป'); end if;
  if indiz.num(s->'era') < indiz.era() then perform indiz.bad(410, 'เซฟนี้เป็นของรอบก่อน ใช้ต่อไม่ได้'); end if;
  b := (s->>'best')::int;
  if lv > 0 then execute 'select indiz.roll_check($1, $2)' using u.email, s; end if; -- เซฟที่ขาดผลสุ่มหรือสุ่มเกินสมุด ไม่เก็บ
  s := jsonb_set(s, '{shop}', case when jsonb_typeof(s->'shop') = 'object' then s->'shop' else '{}'::jsonb end || '{"player": ""}'::jsonb); -- รหัสรับของต้องไม่ถูกเก็บ
  perform indiz.daily(u.email);
  if b < u.best then perform indiz.backup(u.email); end if; -- เริ่มใหม่หรือใช้เซฟที่ด้อยกว่า: เก็บของเดิมไว้ก่อน
  mine := indiz.red_star(u, s); -- ประกาศดาวแดงของตัวเองที่เพิ่งได้ ส่งกลับให้เจ้าตัวเห็นครั้งนี้ครั้งเดียว (me)
  update indiz.members m set save = s, best = b, seen = now() where m.email = u.email;
  if jsonb_typeof(s->'mail') = 'array' then update indiz.mail x set done = now() where x.email = u.email and x.done is null and s->'mail' @> to_jsonb(x.id); end if;
  return jsonb_build_object('ok', true, 'roll', lv, 'era', indiz.era(), 'now', floor(extract(epoch from now()) * 1000), 'mail', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'ops', q.ops, 'note', q.note, 'title', q.title, 'kind', q.kind, 'at', q.at, 'until', q.until) order by q.id), '[]'::jsonb)
    from (select * from indiz.mail x where x.email = u.email and x.done is null and (x.until is null or x.until > now()) order by (x.kind = 'fix' or x.ops ? 'set') desc, x.id limit 50) q),
    'shout', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'heroes', q.heroes, 'star', q.star, 'me', q.me) order by q.id), '[]'::jsonb)
    from (select x.id, x.heroes, x.star, x.email = u.email as me, left(coalesce(m.save->>'name', ''), 16) as name from indiz.shout x join indiz.members m on m.email = x.email
      where (x.email <> u.email and not m.hidden or x.id = mine) and x.at > now() - interval '10 minutes' and m.banned is null order by x.id desc limit 5) q));
end $$;

create or replace function public.indiz_leave(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1);
begin update indiz.members m set token = null, seen = now() where m.email = u.email; return '{"ok": true}'::jsonb; end $$;

-- ผู้เล่นบนแผนที่: page = บท (นับจาก 0) ได้ไม่เกิน 10 คนต่อด่าน คนที่เล่นล่าสุดก่อน  page = null ได้ 50 อันดับที่ไปไกลสุด
-- ส่งออกเฉพาะชื่อ รูป ดาวของรูป จำนวนมอนสเตอร์ที่กำจัด (คิดเลเวล) และด่าน  ห้ามส่งอีเมลหรือช่องอื่นในเซฟ
create or replace function indiz.num(j jsonb) returns bigint language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'number' then floor(least(greatest(j::numeric, 0), 1e12))::bigint else 0 end $$;
-- รูนที่ฮีโร่ who ใส่อยู่ ให้ผู้เล่นคนอื่นส่องได้: [[ช่อง 0-5, ชุด, ดาว, เลขบวก], ...]  ห้ามส่งออปชัน (sub) และแถว 4 (x) (ผู้ใช้กำหนด 2026-12-31)
create or replace function indiz.rune_look(l jsonb, who text) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(q.at, q.s, q.star, q.lv) order by q.at), '[]'::jsonb) from (select distinct on (indiz.num(v->'at')) indiz.num(v->'at') as at, left(coalesce(v->>'set', ''), 20) as s, indiz.num(v->'star') as star, indiz.num(v->'lv') as lv
    from jsonb_array_elements(case when jsonb_typeof(l) = 'array' then l else '[]'::jsonb end) v where v->>'by' = who and indiz.num(v->'at') < 6 order by 1) q $$;
-- ทีมลงด่านจากเซฟ (teams ช่อง teamNo) ส่งเฉพาะ id ดาว เลเวล และรูนแบบไม่มีออปชัน
create or replace function indiz.stage_team(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with l as (select s->'teams'->least(indiz.num(s->'teamNo'), 9)::int as a),
  t as (select e.k, min(e.i) as i from l, jsonb_array_elements_text(case when jsonb_typeof(l.a) = 'array' and l.a <> '[]'::jsonb then l.a when jsonb_typeof(s->'team') = 'array' then s->'team' else '[]'::jsonb end) with ordinality as e(k, i)
    where jsonb_typeof(s->'heroes'->e.k) = 'object' group by e.k order by 2 limit 4),
  w as materialized (select jsonb_agg(v) as a from jsonb_array_elements(case when jsonb_typeof(s->'runes'->'list') = 'array' then s->'runes'->'list' else '[]'::jsonb end) v where v->>'by' in (select t.k from t))
  select coalesce(jsonb_agg(jsonb_build_object('id', t.k, 'star', indiz.num(s->'heroes'->t.k->'star'), 'lv', indiz.num(s->'heroes'->t.k->'lv'), 'runes', indiz.rune_look(w.a, t.k)) order by t.i), '[]'::jsonb) from t cross join w $$;
-- กรอบรูปโปรไฟล์ที่ใส่อยู่ ('' | 'vip' | 'plus' | กรอบอีเวนต์ใน DATA.frames ที่มีในเซฟ) ตรงกับ game.frame() ใน core.js  บอกแค่ชื่อกรอบ ห้ามส่งวันหมดอายุพรีเมียม
create or replace function indiz.face_frame(s jsonb) returns text language sql stable set search_path = '' as $$
  with t as (select coalesce(s->>'frame', 'plus') as k, extract(epoch from now()) * 1000 as ms), p as (select t.k,
      case when jsonb_typeof(s->'shop'->'until') = 'number' then (s->'shop'->>'until')::numeric > t.ms else false end as vip,
      case when jsonb_typeof(s->'shop'->'plus') = 'number' then (s->'shop'->>'plus')::numeric > t.ms else false end as plus from t)
  select case when p.k = 'ny2027' and s->'frames' ? p.k then p.k when p.k = '' or not p.vip then '' when p.k = 'plus' and p.plus then 'plus' else 'vip' end from p $$;
-- ตารางอันดับแบบจำไว้ใช้ร่วมกัน (ผู้ใช้ให้ทำ 2027-01-02 เดิมสร้างใหม่ทุกครั้งที่มีคนเปิดหน้า ราว 200 ms คนมาพร้อมกันหลังรีเซ็ตแล้วล่ม)
-- key = ชื่อตาราง, q = คำสั่งที่คืน jsonb รายการพร้อมช่อง email (ห้ามใส่ข้อความจากผู้เล่นใน q), mine = ค่าล่าสุดของคนที่ขอดู, o1 o2 = ช่องที่ใช้เรียงมากไปน้อย
-- เก่าเกิน 20 วินาที (conf k = 'top' ปรับได้ 0 = ไม่จำ) คนแรกที่มาสร้างใหม่คนเดียว คนอื่นใช้ของเดิมไปก่อน เก่าเกิน 3 เท่า = รอของใหม่  แถวของตัวเองเป็นค่าล่าสุดเสมอ
create or replace function indiz.board(key text, q text, who text, mine jsonb, o1 text, o2 text) returns jsonb language plpgsql set search_path = '' as $$
declare c indiz.boards; r jsonb; ttl interval := make_interval(secs => coalesce((select x.v from indiz.conf x where x.k = 'top'), 20)); gate bigint := hashtextextended('indiz.board:' || $1, 0); mybuild boolean := true;
begin
  select * into c from indiz.boards b where b.k = $1;
  if c.at > clock_timestamp() - ttl then r := c.v;
  else
    if ttl > interval '0' then
      if c.at > clock_timestamp() - ttl * 3 then mybuild := pg_try_advisory_xact_lock(gate); else perform pg_advisory_xact_lock(gate); end if;
      if mybuild then select * into c from indiz.boards b where b.k = $1; mybuild := coalesce(c.at <= clock_timestamp() - ttl, true); end if; -- คนก่อนหน้าอาจเพิ่งสร้างเสร็จ
    end if;
    if mybuild then
      execute $2 into r;
      if ttl > interval '0' then
        insert into indiz.boards as b values ($1, r, clock_timestamp()) on conflict (k) do update set v = excluded.v, at = excluded.at;
        delete from indiz.boards b where b.at < now() - interval '1 day';
      end if;
    else r := c.v; end if;
  end if;
  return (select coalesce(jsonb_agg(x.e order by x.e->$5 desc, x.e->$6 desc, x.i), '[]'::jsonb) from (
    select t.i, t.e - 'email' || jsonb_build_object('me', t.e->>'email' = $3) || case when t.e->>'email' = $3 then coalesce($4, '{}'::jsonb) else '{}'::jsonb end as e from jsonb_array_elements(r) with ordinality as t(e, i)) x);
end $$;
-- ซ่อน ระงับ หรือลบบัญชีแล้ว ต้องหายจากตารางทันที
create or replace function indiz.board_drop() returns trigger language plpgsql set search_path = '' as $$ begin delete from indiz.boards b where b.k is not null; return null; end $$; -- ต้องมี where (Supabase ไม่ให้ลบทั้งตารางเปล่าๆ)
drop trigger if exists board_drop on indiz.members;
create trigger board_drop after delete or update of hidden, banned on indiz.members for each statement execute function indiz.board_drop();

-- 50 คนที่ไปไกลสุด (มีช่อง email ใช้ผ่าน indiz.board เท่านั้น)
create or replace function indiz.stage_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', b.email, 'name', left(coalesce(b.s->>'name', ''), 16), 'icon', b.icon, 'frame', indiz.face_frame(b.s), 'star', indiz.num(b.s->'heroes'->b.icon->'star'),
    'kills', indiz.num(b.s->'kills'), 'best', b.best, 'n', b.n, 'team', indiz.stage_team(b.s)) order by b.best desc, b.seen desc), '[]'::jsonb) from (
    select a.*, m.save as s, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from (
      select m.email, m.best, m.seen, count(*) over (partition by m.best) as n from indiz.members m where m.best between 1 and 999999 and m.save is not null and m.banned is null and not m.hidden order by m.best desc, m.seen desc limit 50
    ) a join indiz.members m on m.email = a.email) b $$;
create or replace function public.indiz_map(token text, page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); lo int; hi int; r jsonb;
begin
  perform indiz.limit_hits('map:' || u.email, 200);
  if $2 is null then return jsonb_build_object('list', indiz.board('stage', 'select indiz.stage_list()', u.email, jsonb_build_object('best', u.best), 'best', 'none')); end if;
  lo := least(greatest($2, 0), 99999) * 10 + 1; hi := lo + 9;
  with a as (
    select m.email, m.best, m.seen, count(*) over (partition by m.best) as n, row_number() over (partition by m.best order by m.seen desc) as k
      from indiz.members m where m.best between lo and hi and m.save is not null and m.banned is null and not m.hidden
  ), b as (
    select a.*, m.save as s, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from a join indiz.members m on m.email = a.email
      where a.k <= 10 order by a.best desc, a.seen desc limit 100
  )
  select coalesce(jsonb_agg(jsonb_build_object('name', left(coalesce(b.s->>'name', ''), 16), 'icon', b.icon, 'frame', indiz.face_frame(b.s), 'star', indiz.num(b.s->'heroes'->b.icon->'star'),
    'kills', indiz.num(b.s->'kills'), 'best', b.best, 'n', b.n, 'me', b.email = u.email, 'team', indiz.stage_team(b.s)) order by b.best desc, b.seen desc), '[]'::jsonb) into r from b;
  return jsonb_build_object('list', r);
end $$;

-- แจ้งว่าเพิ่งสุ่ม 10 ครั้งได้ SSR หลายตัว: heroes = id ฮีโร่ที่ได้ ต้องมีในเซฟที่ส่งขึ้นมาแล้ว  ครั้งละ 1 ประกาศต่อจำนวนครั้งที่สุ่ม
-- เซิร์ฟเวอร์ไม่รู้ระดับของฮีโร่ เกมฝั่งคนรับจึงกรองเฉพาะ SSR เองอีกที
create or replace function public.indiz_shout(token text, heroes jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); h jsonb := $2; p bigint := indiz.num(u.save->'pulls');
begin
  perform indiz.limit_hits('shout:' || u.email, 20);
  if jsonb_typeof(h) is distinct from 'array' then perform indiz.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  if jsonb_array_length(h) not between 2 and 10 or p < 10
    or exists (select 1 from jsonb_array_elements(h) e where jsonb_typeof(e) <> 'string' or jsonb_typeof(u.save->'heroes'->(e#>>'{}')) is distinct from 'object') then perform indiz.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  if u.hidden then return '{"ok": false}'::jsonb; end if;
  delete from indiz.shout x where x.at < now() - interval '1 day';
  insert into indiz.shout (email, heroes, pulls) values (u.email, h, p) on conflict do nothing;
  return jsonb_build_object('ok', found);
end $$;

revoke all on function public.indiz_shout(text, jsonb), public.indiz_config(), public.indiz_login(), public.indiz_save(text, jsonb), public.indiz_leave(text), public.indiz_map(text, int), public.indiz_resume(text), public.indiz_forget(text, boolean) from public, anon, authenticated;
grant execute on function public.indiz_login() to authenticated;
grant execute on function public.indiz_shout(text, jsonb), public.indiz_config(), public.indiz_save(text, jsonb), public.indiz_leave(text), public.indiz_map(text, int), public.indiz_resume(text), public.indiz_forget(text, boolean) to anon;

-- ---------- สำหรับทีมงาน (รันใน SQL Editor เท่านั้น)
--   select * from indiz.list;                       รายชื่อสมาชิก
--   select * from indiz.saves('อีเมล');             ดูเซฟสำรอง
--   select indiz.restore('อีเมล', เลขเซฟ);          กู้เซฟ (ผู้เล่นต้องเข้าบัญชีใหม่)
--   select indiz.remove('อีเมล');                   ลบบัญชีและเซฟทั้งหมด
create or replace view indiz.list as select email, best as "ด่าน", created as "สมัคร", seen as "เข้าล่าสุด" from indiz.members order by created;
create or replace function indiz.saves(who text) returns table (id bigint, at timestamptz, best text) language sql set search_path = '' as $$
  select b.id, b.at, b.save->>'best' from indiz.backups b where b.email = lower(btrim(who)) order by b.id $$;
create or replace function indiz.restore(who text, n bigint) returns text language plpgsql set search_path = '' as $$
declare w text := lower(btrim(who)); s jsonb; k int; t timestamptz;
begin
  select b.save, b.at into s, t from indiz.backups b where b.email = w and b.id = n; if s is null then return 'ไม่พบเซฟสำรอง'; end if;
  if indiz.num(s->'era') < indiz.era() then return 'เซฟสำรองนี้เป็นของรอบก่อนล้างเซฟ กู้ไม่ได้'; end if;
  -- เซฟก่อนกดเริ่มเกมใหม่: ข้ามแถว new ในสมุดการสุ่ม (gacha.sql) ไม่งั้นเกมจะเริ่มใหม่ทับเซฟที่เพิ่งกู้  ตัวนับเริ่มตามสมุด
  if to_regclass('indiz.rolls') is not null then
    execute 'select max(x.n) from indiz.rolls x where x.email = $1 and x.kind = ''new''' into k using w;
    if k > indiz.num(s->'roll') then s := s || jsonb_build_object('roll', k, 'pulls', 0, 'pity', 0, 'ssr', 0, 'mile', '{}'::jsonb); end if;
  end if;
  -- จดหมายที่รับและแพ็กที่ซื้อหลังเซฟชุดนี้ กลับมาให้รับใหม่ (หมดอายุแล้วได้เวลาเพิ่ม 7 วัน)  ดูเวลาคู่กับเลขในเซฟ เพราะเซฟจำเลขจดหมายแค่ 200 ล่าสุด
  update indiz.mail x set done = null, until = case when x.until is not null then greatest(x.until, now() + interval '7 days') end
    where x.email = w and x.done >= t and not coalesce(s->'mail' @> to_jsonb(x.id), false);
  if to_regprocedure('indiz.pay_again(text,jsonb)') is not null then execute 'select indiz.pay_again($1, $2)' using w, s; end if; -- สร้างใน pay.sql
  perform indiz.backup(w); update indiz.members set save = s, best = (s->>'best')::int, token = null where email = w; return 'กู้แล้ว';
end $$;
create or replace function indiz.remove(who text) returns text language plpgsql set search_path = '' as $$
begin delete from indiz.members where email = lower(btrim(who)); if found then return 'ลบแล้ว'; end if; return 'ไม่พบอีเมลนี้'; end $$;
revoke all on all functions in schema indiz from public;
notify pgrst, 'reload schema';
