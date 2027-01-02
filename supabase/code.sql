-- ไอเทมโค้ดของ Indiz Idle บน Supabase: แอดมินสร้างโค้ดในหน้าแอดมิน ผู้เล่นกรอกในเกม ของเข้ากล่องจดหมาย (indiz.mail) ให้กดรับ
-- วิธีใช้: รัน setup.sql และ admin.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- grp = ชุดของโค้ดที่สร้างพร้อมกัน บัญชีหนึ่งใช้ได้ชุดละ 1 โค้ด  top = ใช้ได้กี่คน (0 = ไม่จำกัด)
create table if not exists indiz.codes (
  code text primary key check (code ~ '^[A-Z0-9]{4,20}$'), grp text not null, ops jsonb not null, title text not null default '', note text not null default '',
  top int not null default 1, used int not null default 0, until timestamptz, off boolean not null default false, by text not null default '', at timestamptz not null default now());
create index if not exists codes_grp on indiz.codes (grp);
create table if not exists indiz.code_uses (
  grp text not null, email text not null references indiz.members on delete cascade, code text not null references indiz.codes on delete cascade, at timestamptz not null default now(), primary key (grp, email));
create index if not exists code_uses_code on indiz.code_uses (code);
alter table indiz.codes enable row level security; alter table indiz.code_uses enable row level security;

-- ผู้เล่นกรอกโค้ด  โค้ดผิดคืน { error } แทนการยกเลิกรายการ เพื่อให้จำนวนครั้งที่ลองถูกนับจริง (กันเดาโค้ด)
create or replace function public.indiz_code(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); c indiz.codes; k text := upper(regexp_replace(coalesce($2, ''), '[\s-]', '', 'g'));
begin
  perform indiz.limit_hits('code:' || u.email, 20);
  select * into c from indiz.codes x where x.code = k for update;
  if c.code is null or c.off then return jsonb_build_object('error', 'ไม่พบโค้ดนี้ ตรวจตัวสะกดอีกครั้ง'); end if;
  -- ใช้โค้ดนี้สำเร็จแล้วแต่คำตอบหาย: ของยังรอในกล่อง ตอบว่าสำเร็จเหมือนเดิม ไม่ส่งของซ้ำ
  if exists (select 1 from indiz.code_uses x where x.grp = c.grp and x.email = u.email and x.code = c.code) and exists (select 1 from indiz.mail m where m.email = u.email and m.by = 'code:' || c.code and m.done is null and m.until > now()) then return '{"ok": true}'::jsonb; end if;
  if exists (select 1 from indiz.code_uses x where x.grp = c.grp and x.email = u.email) then return jsonb_build_object('error', 'บัญชีนี้ใช้โค้ดของกิจกรรมนี้ไปแล้ว'); end if;
  if c.until <= now() then return jsonb_build_object('error', 'โค้ดนี้หมดเวลาแล้ว'); end if;
  if c.top > 0 and c.used >= c.top then return jsonb_build_object('error', 'โค้ดนี้มีคนใช้ครบแล้ว'); end if;
  insert into indiz.code_uses (grp, email, code) values (c.grp, u.email, c.code); -- กดพร้อมกันสองครั้ง: ครั้งที่สองชน primary key ทั้งรายการถูกยกเลิก
  update indiz.codes x set used = x.used + 1 where x.code = c.code;
  insert into indiz.mail (email, ops, note, by, title, kind, until) values (u.email, c.ops, c.note, 'code:' || c.code, case when c.title = '' then 'ของจากไอเทมโค้ด' else c.title end, 'gift', now() + interval '30 days');
  return '{"ok": true}'::jsonb;
end $$;

-- สร้างโค้ด: code = ตั้งเอง (ได้โค้ดเดียว) ว่าง = สุ่มให้ n โค้ด  days = ใช้โค้ดได้กี่วัน (0 = ไม่หมดเวลา)  key = รหัสของการกดครั้งนั้น กดซ้ำได้ชุดเดิม
create or replace function public.indiz_admin_code_new(ops jsonb, title text, note text, key text, code text, n int, top int, days int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); k text := upper(regexp_replace(coalesce($5, ''), '[\s-]', '', 'g')); e timestamptz; t text := left(btrim(coalesce($2, '')), 60); m text := left(btrim(coalesce($3, '')), 500); l jsonb;
begin
  if coalesce(length($4), 0) not between 8 and 80 then perform indiz.bad(400, 'ไม่มีรหัสรายการ'); end if;
  select jsonb_agg(x.code order by x.code) into l from indiz.codes x where x.grp = $4; if l is not null then return jsonb_build_object('codes', l, 'again', true); end if;
  perform indiz.check_ops($1);
  if $1 ? 'set' or exists (select 1 from jsonb_each($1->'add') v where v.value::numeric <= 0) then perform indiz.bad(400, 'โค้ดใช้ได้เฉพาะการเพิ่มของ'); end if;
  if coalesce($6, 0) not between 1 and 200 then perform indiz.bad(400, 'สร้างได้ครั้งละ 1 ถึง 200 โค้ด'); end if;
  if coalesce($7, -1) not between 0 and 100000 then perform indiz.bad(400, 'จำนวนคนต้องอยู่ระหว่าง 0 ถึง 100,000'); end if;
  if coalesce($8, -1) not between 0 and 365 then perform indiz.bad(400, 'จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365'); end if;
  if $8 > 0 then e := now() + make_interval(days => $8); end if;
  if k <> '' then
    if k !~ '^[A-Z0-9]{4,20}$' then perform indiz.bad(400, 'โค้ดต้องเป็นตัวอักษรอังกฤษหรือตัวเลข 4 ถึง 20 ตัว'); end if;
    if $6 <> 1 then perform indiz.bad(400, 'ตั้งชื่อโค้ดเองได้ครั้งละ 1 โค้ด'); end if;
    insert into indiz.codes (code, grp, ops, title, note, top, until, by) values (k, $4, $1, t, m, $7, e, a) on conflict do nothing;
    if not found then perform indiz.bad(409, 'มีโค้ดชื่อนี้แล้ว'); end if;
  else
    -- 10 ตัวจาก 31 ตัวอักษร (ไม่มี I L O 0 1 ที่อ่านสับสน) สุ่มจาก gen_random_uuid ซึ่งเดาไม่ได้
    insert into indiz.codes (code, grp, ops, title, note, top, until, by)
      select (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (('x' || substr(encode(sha256(convert_to(g.s || j, 'UTF8')), 'hex'), 1, 7))::bit(28)::int % 31), 1), '') from generate_series(1, 10) j), $4, $1, t, m, $7, e, a
        from (select gen_random_uuid()::text || gen_random_uuid()::text as s from generate_series(1, $6)) g;
  end if;
  select jsonb_agg(x.code order by x.code) into l from indiz.codes x where x.grp = $4;
  insert into indiz.audit (who, act, data) values (a, 'code_new', jsonb_build_object('ops', $1, 'title', t, 'note', m, 'kind', 'gift', 'code', l->>0, 'n', $6, 'top', $7, 'until', e));
  return jsonb_build_object('codes', l);
end $$;

-- รายการชุดโค้ดล่าสุด (หน้าละ 50 ชุด)
create or replace function public.indiz_admin_codes(page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(to_jsonb(q) order by q.at desc, q.grp), '[]'::jsonb) from (
  select x.grp, min(x.code) as code, count(*) as n, max(x.top) as top, sum(x.used) as used, max(x.until) as until, bool_and(x.off) as off, max(x.title) as title, (array_agg(x.ops))[1] as ops, max(x.at) as at
    from indiz.codes x group by x.grp order by max(x.at) desc, x.grp limit 50 offset 50 * greatest(coalesce($1, 0), 0)) q)); end $$;
-- โค้ดทั้งหมดในชุด และใครใช้ไปแล้ว (200 คนล่าสุด)
create or replace function public.indiz_admin_code_see(grp text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object(
  'codes', (select coalesce(jsonb_agg(jsonb_build_object('code', x.code, 'used', x.used, 'top', x.top) order by x.code), '[]'::jsonb) from indiz.codes x where x.grp = $1),
  'uses', (select coalesce(jsonb_agg(to_jsonb(q) order by q.at desc), '[]'::jsonb) from (select y.email, y.code, y.at, left(coalesce(m.save->>'name', ''), 16) as name from indiz.code_uses y join indiz.members m on m.email = y.email where y.grp = $1 order by y.at desc limit 200) q)); end $$;
-- ปิดหรือเปิดใช้ทั้งชุด คนที่ใช้ไปแล้วไม่ถูกเรียกของคืน
create or replace function public.indiz_admin_code_off(grp text, off boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); c text;
begin
  update indiz.codes x set off = coalesce($2, true) where x.grp = $1; if not found then perform indiz.bad(404, 'ไม่พบโค้ดนี้'); end if;
  select min(x.code) into c from indiz.codes x where x.grp = $1;
  insert into indiz.audit (who, act, data) values (a, case when coalesce($2, true) then 'code_off' else 'code_on' end, jsonb_build_object('code', c)); return '{"ok": true}'::jsonb;
end $$;

revoke all on all functions in schema indiz from public;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'indiz\_admin\_code%' loop
    execute format('revoke all on function %s from public, anon', f); execute format('grant execute on function %s to authenticated', f);
  end loop; end $$;
revoke all on function public.indiz_code(text, text) from public, anon, authenticated;
grant execute on function public.indiz_code(text, text) to anon;
notify pgrst, 'reload schema';
