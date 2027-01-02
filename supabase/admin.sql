-- หลังบ้านแอดมินของ Indiz Idle (หน้าเว็บอยู่ที่ game/admin/)  ต้องรัน setup.sql ก่อน แล้วรันไฟล์นี้ใน SQL Editor (รันซ้ำได้)
-- ตั้งแอดมิน: Supabase > Authentication > Users > Add user (อีเมล + รหัสผ่าน ติ๊ก Auto Confirm) แล้วรัน  select indiz.admin_add('อีเมล');
-- ถอนสิทธิ์:  select indiz.admin_drop('อีเมล');    ดูรายชื่อ:  select * from indiz.admins;
-- สิทธิ์ผูกกับ uid ไม่ใช่อีเมล คนที่สมัครบัญชีเองจึงเข้าไม่ได้  ทุกฟังก์ชัน indiz_admin_* ต้องเรียก indiz.admin() เป็นบรรทัดแรกเสมอ
create table if not exists indiz.admins (uid uuid primary key references auth.users on delete cascade, email text not null, at timestamptz not null default now());
create table if not exists indiz.audit (id bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, act text not null, email text, data jsonb, key text unique);
create index if not exists audit_email on indiz.audit (email, id);
alter table indiz.admins enable row level security;
alter table indiz.audit enable row level security;

create or replace function indiz.admin_add(who text) returns text language plpgsql set search_path = '' as $$
declare i uuid;
begin
  select a.id into i from auth.users a where lower(a.email) = lower(btrim(who)); if i is null then return 'ยังไม่มีผู้ใช้นี้ใน Authentication > Users'; end if;
  insert into indiz.admins (uid, email) values (i, lower(btrim(who))) on conflict (uid) do update set email = excluded.email; return 'เป็นแอดมินแล้ว';
end $$;
create or replace function indiz.admin_drop(who text) returns text language plpgsql set search_path = '' as $$
begin delete from indiz.admins where email = lower(btrim(who)); if found then return 'ถอนสิทธิ์แล้ว'; end if; return 'ไม่พบ'; end $$;

-- อีเมลของแอดมินที่เรียกอยู่ ไม่ใช่แอดมิน = 403
create or replace function indiz.admin() returns text language plpgsql stable set search_path = '' as $$
declare e text;
begin select a.email into e from indiz.admins a where a.uid = auth.uid(); if e is null then perform indiz.bad(403, 'บัญชีนี้ไม่มีสิทธิ์แอดมิน'); end if; return e; end $$;

-- ops = { "add": { ช่อง: ตัวเลข }, "set": { ช่อง: ตัวเลข } }  ชื่อช่องอยู่ใน OPS ของ game/core.js เกมล้างค่าอีกชั้นตอนทำจริง
create or replace function indiz.check_ops(ops jsonb) returns void language plpgsql set search_path = '' as $$
declare h text; k text; v jsonb; n int := 0;
begin
  if jsonb_typeof(ops) is distinct from 'object' then perform indiz.bad(400, 'รายการไม่ถูกต้อง'); end if;
  for h, v in select * from jsonb_each(ops) loop
    if h not in ('add', 'set') or jsonb_typeof(v) <> 'object' then perform indiz.bad(400, 'รายการไม่ถูกต้อง'); end if;
  end loop;
  for k, v in select e.key, e.value from jsonb_each(ops) o, jsonb_each(o.value) e loop
    n := n + 1; if k !~ '^[a-z0-9_]+(\.[a-z0-9_]+){0,2}$' or jsonb_typeof(v) <> 'number' then perform indiz.bad(400, 'รายการไม่ถูกต้อง'); end if;
  end loop;
  if n < 1 or n > 60 then perform indiz.bad(400, 'ต้องมี 1 ถึง 60 รายการ'); end if;
end $$;

-- อีเมลของสมาชิกที่ยืนยันด้วย Google แล้ว  จับคู่แบบเดียวกับ indiz_login: อีเมลตรงกันก่อน ไม่มีจึงใช้กล่อง Gmail เดียวกันที่ด่านไกลสุด (แก้ที่หนึ่งต้องแก้อีกที่)
create or replace function indiz.googled() returns text[] language sql stable set search_path = '' as $$
  select coalesce(array_agg(distinct y.e) filter (where y.e is not null), '{}') from (
    select coalesce((select m.email from indiz.members m where m.email = i.e), (select m.email from indiz.members m where indiz.mailbox(m.email) = indiz.mailbox(i.e) order by m.best desc, m.created limit 1)) as e
    from (select distinct lower(btrim(x.identity_data->>'email')) as e from auth.identities x where x.provider = 'google' and x.identity_data->>'email_verified' = 'true') i) y $$;

-- ---------- ฟังก์ชันที่หน้าแอดมินเรียก
create or replace function public.indiz_admin_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  return (select jsonb_build_object('email', a, 'members', count(*), 'today', count(*) filter (where m.seen > now() - interval '1 day'), 'banned', count(*) filter (where m.banned is not null), 'google', count(*) filter (where m.email = any(indiz.googled())), 'ai', count(*) filter (where m.email like '%@ai.indiz'),
    'pending', (select count(*) from indiz.mail x where x.done is null and (x.until is null or x.until > now()))) from indiz.members m);
end $$;

-- google = true เฉพาะคนที่ผูก Google แล้ว, false เฉพาะคนที่ยังไม่ผูก (ไม่รวมผู้เล่น AI จาก ai.sql), null ทุกคน
drop function if exists public.indiz_admin_list(text, text, int);
create or replace function public.indiz_admin_list(q text, sort text, page int, google boolean default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); f text := lower(btrim(coalesce($1, ''))); r jsonb; n bigint; g text[] := indiz.googled();
begin
  select count(*) into n from indiz.members m where (f = '' or strpos(m.email, f) > 0 or strpos(lower(coalesce(m.save->>'name', '')), f) > 0) and ($4 is null or (m.email = any(g)) = $4 and m.email not like '%@ai.indiz');
  select coalesce(jsonb_agg(to_jsonb(t) - 'o' order by t.o), '[]'::jsonb) into r from (
    select m.email, m.best, m.seen, m.created, m.days, m.banned, m.hidden, m.email = any(g) as google, m.save->>'name' as name, m.save->'gems' as gems, m.save->'gold' as gold, m.save->'kills' as kills, m.save->'pulls' as pulls, m.save->'tower' as tower,
      (select count(*) from jsonb_object_keys(case when jsonb_typeof(m.save->'heroes') = 'object' then m.save->'heroes' else '{}'::jsonb end)) as heroes,
      (select count(*) from indiz.mail x where x.email = m.email and x.done is null and (x.until is null or x.until > now())) as pending,
      row_number() over (order by case $2 when 'best' then m.best when 'gems' then indiz.num(m.save->'gems') when 'created' then extract(epoch from m.created) when 'days' then m.days when 'pulls' then indiz.num(m.save->'pulls') else extract(epoch from m.seen) end desc, m.email) as o
    from indiz.members m where (f = '' or strpos(m.email, f) > 0 or strpos(lower(coalesce(m.save->>'name', '')), f) > 0) and ($4 is null or (m.email = any(g)) = $4 and m.email not like '%@ai.indiz')
    order by o limit 50 offset greatest(coalesce($3, 0), 0) * 50) t;
  return jsonb_build_object('total', n, 'list', r);
end $$;

create or replace function public.indiz_admin_get(email text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); m indiz.members;
begin
  select * into m from indiz.members x where x.email = $1; if m.email is null then perform indiz.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  return jsonb_build_object('email', m.email, 'best', m.best, 'seen', m.seen, 'created', m.created, 'days', m.days, 'banned', m.banned, 'hidden', m.hidden, 'google', m.email = any(indiz.googled()), 'save', m.save,
    'backups', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'at', b.at, 'day', b.day, 'best', b.save->'best', 'gems', b.save->'gems', 'gold', b.save->'gold') order by b.id desc), '[]'::jsonb) from indiz.backups b where b.email = m.email),
    'mail', (select coalesce(jsonb_agg(to_jsonb(t) - 'email' order by t.id desc), '[]'::jsonb) from (select * from indiz.mail x where x.email = m.email order by x.id desc limit 30) t),
    'audit', (select coalesce(jsonb_agg(to_jsonb(t) - 'key' order by t.id desc), '[]'::jsonb) from (select * from indiz.audit x where x.email = m.email order by x.id desc limit 30) t));
end $$;

-- email = null ส่งให้ทุกบัญชีที่มีอยู่ตอนนี้และไม่ถูกระงับ (เพิ่มได้อย่างเดียว ห้าม set หรือลด)  key = รหัสของการกดครั้งนั้น กดซ้ำหรือเน็ตหลุดแล้วส่งใหม่จะไม่แจกซ้ำ
-- kind = gift thanks sorry info  รายการที่มี set หรือลดค่าเป็น fix เสมอ (มีผลทันที ไม่เข้ากล่อง ไม่หมดอายุ)  days = รับได้กี่วัน (null หรือ 0 = ไม่หมดเวลา)  ops ว่างได้ถ้ามีข้อความ
drop function if exists public.indiz_admin_send(text, jsonb, text, text);
create or replace function public.indiz_admin_send(email text, ops jsonb, note text, key text, title text default null, kind text default null, days int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); n int; t text := left(btrim(coalesce($3, '')), 500); h text := left(btrim(coalesce($5, '')), 60); k text := coalesce($6, 'gift'); e timestamptz;
begin
  if $2 = '{}'::jsonb then if t = '' then perform indiz.bad(400, 'ต้องมีของหรือข้อความอย่างน้อยหนึ่งอย่าง'); end if; else perform indiz.check_ops($2); end if;
  if coalesce(length($4), 0) not between 8 and 80 then perform indiz.bad(400, 'ไม่มีรหัสรายการ'); end if;
  if k not in ('gift', 'thanks', 'sorry', 'info') then perform indiz.bad(400, 'ประเภทจดหมายไม่ถูกต้อง'); end if;
  if coalesce($7, 0) not between 0 and 365 then perform indiz.bad(400, 'จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365'); end if;
  if $2 ? 'set' or exists (select 1 from jsonb_each(coalesce($2->'add', '{}'::jsonb)) v where v.value::numeric < 0) then
    if $1 is null then perform indiz.bad(400, 'แจกทุกคนใช้ได้เฉพาะการเพิ่ม'); end if; k := 'fix';
  elsif $7 > 0 then e := now() + make_interval(days => $7); end if;
  insert into indiz.audit (who, act, email, data, key) values (a, case when $1 is null then 'send_all' else 'send' end, $1, jsonb_build_object('ops', $2, 'note', t, 'title', h, 'kind', k, 'until', e), $4) on conflict do nothing;
  if not found then return '{"count": 0, "again": true}'::jsonb; end if;
  if $1 is not null then perform indiz.backup($1); end if;
  insert into indiz.mail (email, ops, note, by, title, kind, until) select m.email, $2, t, a, h, k, e from indiz.members m where case when $1 is null then m.banned is null else m.email = $1 end;
  get diagnostics n = row_count; if n = 0 then perform indiz.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  return jsonb_build_object('count', n);
end $$;

-- ยกเลิกรายการที่ผู้เล่นยังไม่ได้รับ (ถ้าเกมรับไปแล้วแต่ยังไม่ได้ส่งเซฟกลับ จะยกเลิกไม่ทัน)
create or replace function public.indiz_admin_cancel(id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); x indiz.mail;
begin
  delete from indiz.mail d where d.id = $1 and d.done is null returning * into x; if x.id is null then perform indiz.bad(404, 'รับไปแล้วหรือไม่มีรายการนี้'); end if;
  insert into indiz.audit (who, act, email, data) values (a, 'cancel', x.email, jsonb_build_object('ops', x.ops, 'note', x.note)); return '{"ok": true}'::jsonb;
end $$;

-- banned = เหตุผล (ผู้เล่นเห็น) หรือ null = ปลด
create or replace function public.indiz_admin_flag(email text, banned text, hidden boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); b text := nullif(left(btrim(coalesce($2, '')), 200), '');
begin
  update indiz.members m set banned = b, hidden = coalesce($3, false) where m.email = $1; if not found then perform indiz.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  insert into indiz.audit (who, act, email, data) values (a, 'flag', $1, jsonb_build_object('banned', b, 'hidden', coalesce($3, false))); return '{"ok": true}'::jsonb;
end $$;

create or replace function public.indiz_admin_restore(email text, id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); r text;
begin
  r := indiz.restore($1, $2); if r <> 'กู้แล้ว' then perform indiz.bad(404, r); end if;
  insert into indiz.audit (who, act, email, data) values (a, 'restore', $1, jsonb_build_object('backup', $2)); return '{"ok": true}'::jsonb;
end $$;

create or replace function public.indiz_admin_log(page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(to_jsonb(t) - 'key' order by t.id desc), '[]'::jsonb) from (select * from indiz.audit x order by x.id desc limit 50 offset greatest(coalesce($1, 0), 0) * 50) t)); end $$;

-- ข้อมูลสรุปเมต้าฮีโร่ (game/admin/meta.js): คนละ 1 แถว ไม่มีชื่อและอีเมล  ai = true รวมผู้เล่น AI
-- teams = ทีมที่ใช้ในแต่ละอันดับ  หอคอยกับบอสโลกอ่านจาก save.used เซฟเก่าที่ยังไม่มีได้ช่องว่าง
create or replace function public.indiz_admin_meta(ai boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('best', m.best, 'tower', indiz.num(m.save->'tower'), 'pts', r.pts, 'win', r.win, 'lose', r.lose, 'raid', (select h.best from indiz.raid_hits h where h.email = m.email and h.best > 0 order by h.week desc limit 1),
    'own', (select coalesce(jsonb_object_agg(e.k, indiz.num(e.v->'star')), '{}'::jsonb) from jsonb_each(case when jsonb_typeof(m.save->'heroes') = 'object' then m.save->'heroes' else '{}'::jsonb end) e(k, v)),
    'teams', jsonb_build_object('stage', (select coalesce(jsonb_agg(t->'id'), '[]'::jsonb) from jsonb_array_elements(indiz.stage_team(m.save)) t), 'arena', indiz.arena_team(m.save)->'team', 'tower', coalesce(m.save->'used'->'tower', '[]'::jsonb), 'raid', coalesce(m.save->'used'->'raid', '[]'::jsonb)))), '[]'::jsonb)
  from indiz.members m left join indiz.arena r on r.email = m.email where m.save is not null and m.banned is null and not m.hidden and (coalesce($1, false) or m.email not like '%@ai.indiz')));
end $$;

-- ตู้เรทอัพ (ตาราง indiz.banners ใน setup.sql ผู้ใช้ให้ทำ 2027-01-02): รายการทั้งหมด รวมที่รอเปิดและปิดแล้ว
create or replace function public.indiz_admin_banners() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'list', (select coalesce(jsonb_agg(indiz.banner_json(b) order by b.start desc, b.id), '[]'::jsonb) from indiz.banners b)); end $$;
-- id ว่าง = สร้างใหม่  ssr = SSR อีก 4 องค์ (ไม่รวม up)  เปิดแล้วเปลี่ยนฮีโร่และวันเปิดไม่ได้ เพราะผู้เล่นสุ่มและนับภารกิจตู้ไปแล้ว  ฮีโร่เป็น SSR จริงไหม หน้าแอดมินเลือกจากรายชื่อในเกมให้ และเกมข้ามตู้ที่มีตัวไม่ถูกต้อง
create or replace function public.indiz_admin_banner_set(id text, name text, en text, up text, ssr jsonb, start timestamptz, stop timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); b indiz.banners; n text := btrim(coalesce($2, '')); e text := btrim(coalesce($3, '')); l text[]; s timestamptz := greatest($6, now()); k text; i int := 1;
begin
  if n = '' or length(n) > 24 or length(e) > 24 or n ~ '[<>&"''`[:cntrl:]]' or e ~ '[<>&"''`[:cntrl:]]' then perform indiz.bad(400, 'ชื่อตู้ต้องมี 1 ถึง 24 ตัวอักษร และไม่มีเครื่องหมายพิเศษ'); end if;
  if $6 is null then perform indiz.bad(400, 'ใส่วันเปิดตู้'); end if;
  if jsonb_typeof($5) is distinct from 'array' or coalesce($4, '') !~ '^[a-z]{2,20}$' then perform indiz.bad(400, 'เลือกฮีโร่ไม่ครบ'); end if;
  select array_agg(x.v order by x.o) into l from jsonb_array_elements_text($5) with ordinality x(v, o);
  if coalesce(cardinality(l), 0) <> 4 or exists (select 1 from unnest(l) x where x is null or x !~ '^[a-z]{2,20}$') or (select count(distinct x) from unnest(l || $4) x) <> 5 then perform indiz.bad(400, 'ต้องเลือก SSR อีก 4 องค์ ไม่ซ้ำกัน'); end if;
  l := array[$4] || l; lock table indiz.banners in share row exclusive mode;
  if $1 is not null then
    select * into b from indiz.banners x where x.id = $1; if b.id is null then perform indiz.bad(404, 'ไม่พบตู้นี้'); end if;
    if b.start <= now() then if b.up <> $4 or not (b.ssr @> l and l @> b.ssr) then perform indiz.bad(400, 'ตู้นี้เปิดแล้ว เปลี่ยนฮีโร่ไม่ได้ ให้ปิดตู้แล้วสร้างใหม่'); end if; s := b.start; l := b.ssr; end if;
  end if;
  if $7 is not null and $7 <= greatest(s, now()) then perform indiz.bad(400, 'วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง'); end if;
  if exists (select 1 from indiz.banners x where x.id is distinct from $1 and x.up = $4 and x.start < coalesce($7, 'infinity') and coalesce(x.stop, 'infinity') > s) then perform indiz.bad(409, 'ฮีโร่เรทอัพตัวนี้มีอีกตู้ที่เปิดช่วงเดียวกัน'); end if;
  -- เปิดพร้อมกันได้ไม่เกิน 4 ตู้ (แถบซ้ายในเกมมีที่เท่านี้)  นับ ณ เวลาที่แต่ละตู้เริ่มเปิด
  if exists (select 1 from (select s as t union select x.start from indiz.banners x where x.id is distinct from $1 and x.start > s and x.start < coalesce($7, 'infinity')) p where (select count(*) from indiz.banners y where y.id is distinct from $1 and y.start <= p.t and coalesce(y.stop, 'infinity') > p.t) >= 4) then perform indiz.bad(409, 'เปิดพร้อมกันได้ไม่เกิน 4 ตู้'); end if;
  if b.id is null then
    k := 'up_' || $4 || '_' || to_char(s at time zone 'Asia/Bangkok', 'YYMMDD'); while exists (select 1 from indiz.banners x where x.id = k || case when i > 1 then '_' || i else '' end) loop i := i + 1; end loop; k := k || case when i > 1 then '_' || i else '' end;
    insert into indiz.banners (id, name, en, up, ssr, start, stop) values (k, n, e, $4, l, s, $7);
  else k := b.id; update indiz.banners x set name = n, en = e, up = $4, ssr = l, start = s, stop = $7, at = now() where x.id = k; end if;
  insert into indiz.audit (who, act, data) values (a, case when b.id is null then 'banner_new' else 'banner_set' end, jsonb_build_object('banner', k, 'title', n, 'ssr', to_jsonb(l), 'start', s, 'stop', $7)); return jsonb_build_object('id', k);
end $$;
-- เปิดอยู่ = ปิดทันที (ผู้เล่นยังรับรางวัลภารกิจที่ครบแล้วได้)  ยังไม่เปิด = ลบทิ้ง
create or replace function public.indiz_admin_banner_off(id text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); b indiz.banners;
begin
  lock table indiz.banners in share row exclusive mode; select * into b from indiz.banners x where x.id = $1; if b.id is null then perform indiz.bad(404, 'ไม่พบตู้นี้'); end if;
  if b.start > now() then delete from indiz.banners x where x.id = $1; elsif b.stop is null or b.stop > now() then update indiz.banners x set stop = now(), at = now() where x.id = $1; else perform indiz.bad(409, 'ตู้นี้ปิดไปแล้ว'); end if;
  insert into indiz.audit (who, act, data) values (a, case when b.start > now() then 'banner_del' else 'banner_off' end, jsonb_build_object('banner', b.id, 'title', b.name)); return '{"ok": true}'::jsonb;
end $$;

-- ดันเจี้ยนพิเศษ (ตาราง indiz.souls ใน setup.sql ผู้ใช้ให้ทำ 2027-01-02): รอบเปิดทั้งหมด
create or replace function public.indiz_admin_souls() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'list', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'soul', x.soul, 'start', floor(extract(epoch from x.start) * 1000), 'stop', floor(extract(epoch from x.stop) * 1000)) order by x.start desc, x.id desc), '[]'::jsonb) from indiz.souls x)); end $$;
-- id ว่าง = รอบใหม่ (วันเปิดที่ผ่านมาแล้ว = เปิดทันที)  รอบที่เคยเปิดแล้วแก้ได้แค่วันปิด เพราะผู้เล่นนับการันตีของรอบนั้นไปแล้ว  ดันนี้มีในเกมจริงไหม หน้าแอดมินเลือกจากรายชื่อในเกมให้
create or replace function public.indiz_admin_soul_set(id bigint, soul text, start timestamptz, stop timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); b indiz.souls; k text := $2; s timestamptz := case when $3 is not null then greatest($3, now()) end; n bigint;
begin
  lock table indiz.souls in share row exclusive mode;
  if $1 is not null then
    select * into b from indiz.souls x where x.id = $1; if b.id is null then perform indiz.bad(404, 'ไม่พบรอบนี้'); end if;
    k := b.soul; if b.start <= now() then s := b.start; end if;
  end if;
  if coalesce(k, '') !~ '^s_[a-z0-9_]{1,30}$' then perform indiz.bad(400, 'เลือกดันเจี้ยนก่อน'); end if;
  if s is null or $4 is null or not isfinite(s) or not isfinite($4) then perform indiz.bad(400, 'ใส่วันเปิดและวันปิด'); end if;
  if $4 <= greatest(s, now()) then perform indiz.bad(400, 'วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง'); end if;
  if $4 > s + interval '1 year' then perform indiz.bad(400, 'เปิดได้ไม่เกิน 1 ปีต่อรอบ'); end if;
  if exists (select 1 from indiz.souls x where x.id is distinct from $1 and x.start < $4 and x.stop > s) then perform indiz.bad(409, 'ช่วงนี้มีดันพิเศษเปิดอยู่แล้ว เปิดได้ทีละดัน'); end if;
  if b.id is null then insert into indiz.souls (soul, start, stop) values (k, s, $4) returning souls.id into n;
  else n := b.id; update indiz.souls x set start = s, stop = $4, at = now() where x.id = n; end if;
  insert into indiz.audit (who, act, data) values (a, case when b.id is null then 'soul_new' else 'soul_set' end, jsonb_build_object('soul', k, 'start', s, 'stop', $4)); return jsonb_build_object('id', n);
end $$;
-- เปิดอยู่ = ปิดทันที  ยังไม่เปิด = ลบทิ้ง
create or replace function public.indiz_admin_soul_off(id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); b indiz.souls;
begin
  lock table indiz.souls in share row exclusive mode; select * into b from indiz.souls x where x.id = $1; if b.id is null then perform indiz.bad(404, 'ไม่พบรอบนี้'); end if;
  if b.start > now() then delete from indiz.souls x where x.id = $1; elsif b.stop > now() then update indiz.souls x set stop = now(), at = now() where x.id = $1; else perform indiz.bad(409, 'รอบนี้ปิดไปแล้ว'); end if;
  insert into indiz.audit (who, act, data) values (a, case when b.start > now() then 'soul_del' else 'soul_off' end, jsonb_build_object('soul', b.soul)); return '{"ok": true}'::jsonb;
end $$;

-- Supabase ให้สิทธิ์ฟังก์ชันใหม่ใน public กับ anon เอง จึงต้องถอนตรงๆ
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'indiz\_admin\_%' loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
revoke all on all functions in schema indiz from public;
notify pgrst, 'reload schema';
