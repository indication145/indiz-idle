-- กาชาบนเซิร์ฟเวอร์ (ผู้ใช้ให้ทำ 2027-01-01 แผนอยู่ใน ROADMAP.md หัวข้อ 20)  รันหลัง setup.sql admin.sql (รันซ้ำได้)
-- สมุดการสุ่ม: ทุกครั้งที่สุ่ม เซิร์ฟเวอร์เขียน 1 แถว  เซฟจำว่าใส่ผลถึงแถวไหนแล้วที่ save.roll  เซฟที่ตามหลังสมุดไม่ถูกเก็บ (409) เกมต้องมาเอาแถวที่ขาดไปใส่ก่อน จึงย้อนเซฟมาสุ่มใหม่ไม่ได้
-- การสุ่มคิดที่ Edge Function `gacha` (supabase/functions/gacha/) ซึ่งเรียก _roll_open แล้ว _roll_end ด้วย service_role เท่านั้น ห้ามเปิดให้ anon
-- สวิตช์ (ไม่ต้องขึ้นเว็บ):  insert into indiz.conf values ('roll', 1) on conflict (k) do update set v = excluded.v;
--   0 = ปิด สุ่มในเครื่องแบบเดิม   1 = เซิร์ฟเวอร์สุ่ม แต่ยังรับเซฟจากเกมรุ่นเก่าที่สุ่มในเครื่อง   2 = บังคับ จำนวนสุ่มในเซฟเกินสมุดแล้วหลุดจากบัญชี เข้าใหม่ได้เซฟในบัญชี
-- เคยเปิดแล้วปิดกลับเป็น 0: คนที่สุ่มระหว่างปิดจะมีจำนวนสุ่มเกินสมุด ก่อนเปิดใหม่ต้องรัน  select indiz.roll_sync();
create table if not exists indiz.rolls (
  email text not null references indiz.members on delete cascade, n int not null, key uuid not null, kind text not null check (kind in ('pull', 'box', 'mile', 'new')),
  arg jsonb not null default '{}', out jsonb not null default '{}', st jsonb not null, at timestamptz not null default now(), primary key (email, n), unique (email, key));
-- สถานะที่เซิร์ฟเวอร์ถือเอง: st = { pulls, pity, ssr, mile, free: วันที่ใช้สุ่มฟรีล่าสุด, have: ฮีโร่ที่เคยมี }  ตัวนับการันตีห้ามอ่านจากเซฟ
create table if not exists indiz.roll_state (email text primary key references indiz.members on delete cascade, seq int not null default 0, st jsonb not null);
alter table indiz.rolls enable row level security;
alter table indiz.roll_state enable row level security;

create or replace function indiz.roll_of(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('pulls', indiz.num(s->'pulls'), 'pity', indiz.num(s->'pity'), 'ssr', indiz.num(s->'ssr'), 'mile', case when jsonb_typeof(s->'mile') = 'object' then s->'mile' else '{}'::jsonb end, 'free', left(coalesce(s->>'freeDay', ''), 10), 'have', '[]'::jsonb) $$;
-- สถานะของผู้เล่น (ล็อกแถว) ยังไม่มี = เริ่มจากเซฟที่อยู่ในบัญชี ตัวนับการันตีจึงไม่หาย
create or replace function indiz.roll_row(who text) returns indiz.roll_state language plpgsql set search_path = '' as $$
declare r indiz.roll_state;
begin
  insert into indiz.roll_state (email, st) select m.email, indiz.roll_of(m.save) from indiz.members m where m.email = who on conflict do nothing;
  select * into r from indiz.roll_state x where x.email = who for update; return r;
end $$;
create or replace function indiz.roll_json(r indiz.rolls) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('n', r.n, 'kind', r.kind, 'arg', r.arg, 'out', r.out, 'st', r.st - 'have', 'at', floor(extract(epoch from r.at) * 1000)) $$;

-- เรียกจาก indiz_save ก่อนเก็บเซฟ เมื่อเปิดสวิตช์
create or replace function indiz.roll_check(who text, s jsonb) returns void language plpgsql set search_path = '' as $$
declare r indiz.roll_state := indiz.roll_row(who); k numeric := indiz.num(s->'roll'); more boolean; first boolean; lv int;
begin
  if k < r.seq then perform indiz.bad(409, 'มีผลอัญเชิญที่ยังไม่เข้าเซฟ'); end if;
  select m.save is null into first from indiz.members m where m.email = who; select c.v into lv from indiz.conf c where c.k = 'roll';
  if r.seq = 0 and k = 0 and (first or lv = 1) then update indiz.roll_state x set st = indiz.roll_of(s) || jsonb_build_object('have', r.st->'have') where x.email = who; return; end if; -- ยังไม่เคยสุ่มบนเซิร์ฟเวอร์: เดินตามเซฟ
  if k > r.seq or indiz.num(s->'pulls') > indiz.num(r.st->'pulls') then perform indiz.bad(401, 'เซฟนี้ไม่ตรงกับบัญชี'); end if;
  -- ภารกิจตู้ที่เซฟบอกว่ารับแล้ว (เกมรุ่นเก่าเคยแจกในเครื่องตอนต่อเซิร์ฟเวอร์ไม่ได้): จดว่ารับแล้วด้วย จะได้รับซ้ำไม่ได้  เพิ่มได้อย่างเดียว ลดไม่ได้
  if exists (select 1 from jsonb_each(r.st->'mile') q where indiz.num(s->'mile'->q.key->'got') > indiz.num(q.value->'got')) then
    update indiz.roll_state x set st = jsonb_set(r.st, '{mile}', (select jsonb_object_agg(q.key, q.value || jsonb_build_object('got', least(99, greatest(indiz.num(q.value->'got'), indiz.num(s->'mile'->q.key->'got'))))) from jsonb_each(r.st->'mile') q)) where x.email = who; end if;
end $$;
-- ตั้งสถานะใหม่จากเซฟในบัญชี ใช้หลังปิดสวิตช์ไประยะหนึ่ง  แถวในสมุดไม่หาย
create or replace function indiz.roll_sync() returns int language plpgsql set search_path = '' as $$
declare n int; begin
  update indiz.roll_state x set st = indiz.roll_of(m.save) || jsonb_build_object('have', x.st->'have') from indiz.members m where m.email = x.email and m.save is not null and indiz.num(m.save->'pulls') > indiz.num(x.st->'pulls'); get diagnostics n = row_count; return n; end $$;

-- ---------- เรียกจาก Edge Function
-- key = รหัสที่เกมสุ่มมา 1 ครั้งต่อการกด ส่งซ้ำได้ผลเดิม ไม่เสียเพชรซ้ำ
create or replace function public.indiz_roll_open(token text, key uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); r indiz.roll_state; w indiz.rolls;
begin
  perform indiz.limit_hits('roll:' || u.email, 300); if $2 is null then perform indiz.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  select * into w from indiz.rolls x where x.email = u.email and x.key = $2; if w.n is not null then return jsonb_build_object('done', indiz.roll_json(w)); end if;
  if coalesce((select c.v from indiz.conf c where c.k = 'roll'), 0) = 0 then perform indiz.bad(409, 'ระบบอัญเชิญปิดปรับปรุงชั่วคราว'); end if;
  r := indiz.roll_row(u.email); return jsonb_build_object('seq', r.seq, 'st', r.st, 'save', case when indiz.num(u.save->'era') >= indiz.era() then u.save end, 'bans', indiz.bans_now(), 'now', floor(extract(epoch from now()) * 1000));
end $$;
create or replace function public.indiz_roll_end(token text, key uuid, seq int, kind text, arg jsonb, out_ jsonb, st jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); r indiz.roll_state; w indiz.rolls;
begin
  r := indiz.roll_row(u.email); select * into w from indiz.rolls x where x.email = u.email and x.key = $2; if w.n is not null then return indiz.roll_json(w); end if;
  if r.seq <> $3 then perform indiz.bad(409, 'กำลังอัญเชิญอยู่ ลองใหม่อีกครั้ง'); end if;
  insert into indiz.rolls (email, n, key, kind, arg, out, st) values (u.email, r.seq + 1, $2, $4, $5, $6, $7) returning * into w;
  update indiz.roll_state x set seq = w.n, st = $7 where x.email = u.email; return indiz.roll_json(w);
end $$;

-- ---------- เรียกจากเกม
-- แถวหลังเลข after  เคยเริ่มเกมใหม่แล้ว = เริ่มจากแถวนั้น ของก่อนหน้าไม่ตามมา
create or replace function public.indiz_rolls(token text, after int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); f int;
begin
  perform indiz.limit_hits('rolls:' || u.email, 60); select greatest(coalesce($2, 0), coalesce(max(x.n), 0) - 1) into f from indiz.rolls x where x.email = u.email and x.kind = 'new';
  return jsonb_build_object('list', (select coalesce(jsonb_agg(indiz.roll_json(q) order by q.n), '[]'::jsonb) from (select * from indiz.rolls x where x.email = u.email and x.n > f order by x.n limit 300) q));
end $$;
-- เริ่มเกมใหม่: เก็บเซฟเดิมเป็นเซฟสำรอง ตัวนับเริ่มจากศูนย์  เซฟเก่าส่งกลับมาไม่ได้เพราะจำนวนสุ่มเกินสมุด
create or replace function public.indiz_roll_new(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); r indiz.roll_state;
begin
  perform indiz.limit_hits('rollnew:' || u.email, 10); if coalesce((select c.v from indiz.conf c where c.k = 'roll'), 0) = 0 and not exists (select 1 from indiz.roll_state x where x.email = u.email) then return '{"n": 0}'::jsonb; end if; -- ปิดสวิตช์อยู่แต่มีสมุดแล้ว: ต้องจดว่าเริ่มใหม่ ไม่งั้นเปิดสวิตช์กลับแล้วเกมใหม่ได้ผลสุ่มของเกมเก่า
  r := indiz.roll_row(u.email); perform indiz.backup(u.email);
  insert into indiz.rolls (email, n, key, kind, st) values (u.email, r.seq + 1, gen_random_uuid(), 'new', indiz.roll_of('{}'::jsonb));
  update indiz.roll_state x set seq = r.seq + 1, st = indiz.roll_of('{}'::jsonb) where x.email = u.email; update indiz.members m set save = null, best = 0 where m.email = u.email;
  return jsonb_build_object('n', r.seq + 1);
end $$;

-- ---------- หน้าแอดมิน: ประวัติการสุ่ม 200 ครั้งล่าสุด
create or replace function public.indiz_admin_rolls(email text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('n', q.n, 'kind', q.kind, 'arg', q.arg, 'out', q.out, 'st', q.st - 'have' - 'mile', 'at', q.at) order by q.n desc), '[]'::jsonb) from (select * from indiz.rolls x where x.email = $1 order by x.n desc limit 200) q)); end $$;

-- หน้าแอดมิน แท็บตู้: เปิด ปิด ตั้งเวลาตู้เรทอัพ (ผู้ใช้ให้ทำ 2027-01-02) แยกตามเซิร์ฟเวอร์  เกมกับ Edge Function gacha อ่านค่าเดียวกันผ่าน bans_now
create or replace function public.indiz_admin_bans() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('bans', indiz.bans_now(), 'now', floor(extract(epoch from now()) * 1000)); end $$;
-- from_ ว่าง = ปิดตู้  to_ ว่าง = ไม่มีกำหนดปิด
create or replace function public.indiz_admin_ban(banner text, from_ timestamptz, to_ timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  if coalesce($1, '') !~ '^up_[a-z_]{1,30}$' then perform indiz.bad(400, 'ไม่มีตู้นี้'); end if;
  if $3 is not null and ($2 is null or $3 <= greatest($2, now())) then perform indiz.bad(400, 'เวลาปิดต้องอยู่หลังเวลาเปิดและหลังตอนนี้'); end if;
  insert into indiz.bans (banner, start_at, stop_at, at, who) values ($1, $2, $3, now(), a) on conflict on constraint bans_pkey do update set start_at = excluded.start_at, stop_at = excluded.stop_at, at = now(), who = excluded.who;
  insert into indiz.audit (who, act, data) values (a, 'banner', jsonb_build_object('banner', $1, 'from', $2, 'to', $3)); return jsonb_build_object('bans', indiz.bans_now(), 'now', floor(extract(epoch from now()) * 1000));
end $$;

revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_roll_open(text, uuid), public.indiz_roll_end(text, uuid, int, text, jsonb, jsonb, jsonb), public.indiz_rolls(text, int), public.indiz_roll_new(text), public.indiz_admin_rolls(text), public.indiz_admin_bans(), public.indiz_admin_ban(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.indiz_roll_open(text, uuid), public.indiz_roll_end(text, uuid, int, text, jsonb, jsonb, jsonb) to service_role;
grant execute on function public.indiz_rolls(text, int), public.indiz_roll_new(text) to anon;
grant execute on function public.indiz_admin_rolls(text), public.indiz_admin_bans(), public.indiz_admin_ban(text, timestamptz, timestamptz) to authenticated;
notify pgrst, 'reload schema';
