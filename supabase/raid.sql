-- บอสโลกของ Indiz Idle บน Supabase: เลือดบอสก้อนเดียวของทุกคนรายสัปดาห์ จำกัดจำนวนครั้งต่อวัน และอันดับดาเมจ
-- วิธีใช้: รัน setup.sql และ arena.sql ก่อน (ใช้ indiz.arena_now) แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตัวเลขต้องตรงกับ DATA.raid ใน game/core.js: เปิดเมื่อผ่านด่าน 20 วันละ 3 ครั้ง เลือดต่ำสุด 1000000 รับดาเมจต่อครั้งไม่เกิน 600000
-- ดาเมจคิดที่ Edge Function `arena` (supabase/functions/arena/) เครื่องผู้เล่นเรียก indiz_raid_open/fight/end เองไม่ได้ มีสิทธิ์เฉพาะ service_role
-- ดาวกับรูนยังมาจากเซฟที่เครื่องผู้เล่นส่ง จึงยังห้ามผูกรางวัลใหญ่กับอันดับ
create table if not exists indiz.raid (week date primary key, max bigint not null, total bigint not null default 0); -- max = เลือดบอสของสัปดาห์นั้น
create table if not exists indiz.raid_hits (
  email text not null references indiz.members on delete cascade, week date not null references indiz.raid, day date not null, n int not null default 0, dmg bigint not null default 0, best bigint not null default 0,
  match uuid, primary key (email, week)); -- match = ครั้งที่กดสู้แล้วแต่ยังไม่ส่งผล
create index if not exists raid_top on indiz.raid_hits (week, dmg desc);
alter table indiz.raid_hits add column if not exists seed int, add column if not exists last jsonb; -- last = ผลครั้งล่าสุด { match, hit } ส่งซ้ำแล้วได้ผลเดิม
alter table indiz.raid enable row level security;
alter table indiz.raid_hits enable row level security;

-- แถวของผู้เล่นในสัปดาห์นี้ที่ปรับวันแล้ว (ล็อกแถวไว้) สัปดาห์ใหม่ เลือดบอส = ดาเมจรวมของสัปดาห์ก่อน แต่ไม่ต่ำกว่า 1000000
create or replace function indiz.raid_row(who text) returns indiz.raid_hits language plpgsql set search_path = '' as $$
declare a indiz.raid_hits; t record;
begin
  select * into t from indiz.arena_now();
  insert into indiz.raid (week, max) values (t.w, greatest(1000000, coalesce((select r.total from indiz.raid r where r.week = t.w - 7), 0))) on conflict (week) do nothing;
  insert into indiz.raid_hits (email, week, day) values (who, t.w, t.d) on conflict (email, week) do nothing;
  update indiz.raid_hits x set n = case when x.day = t.d then x.n else 0 end, day = t.d where x.email = who and x.week = t.w returning * into a;
  return a;
end $$;
-- สถานะที่ส่งให้เกม: เลือดบอส จำนวนครั้ง ดาเมจของเรา อันดับ และเลือดสุดท้ายของสัปดาห์ก่อนที่เราร่วมตี
create or replace function indiz.raid_state(a indiz.raid_hits) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('week', a.week, 'max', r.max, 'total', r.total, 'n', a.n, 'dmg', a.dmg, 'best', a.best,
    'people', (select count(*) from indiz.raid_hits x where x.week = a.week and x.dmg > 0),
    'rank', case when a.dmg > 0 then (select count(*) + 1 from indiz.raid_hits x join indiz.members m on m.email = x.email where x.week = a.week and x.dmg > a.dmg and m.banned is null and not m.hidden) end,
    'prev', (select jsonb_build_object('week', p.week, 'max', p.max, 'total', p.total) from indiz.raid_hits x join indiz.raid p on p.week = x.week where x.email = a.email and x.week < a.week and x.dmg > 0 order by x.week desc limit 1))
  from indiz.raid r where r.week = a.week $$;

-- อันดับดาเมจ 50 คนแรก (มีช่อง email ใช้ผ่าน indiz.board เท่านั้น)
create or replace function indiz.raid_list(w date) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.save->>'name', ''), 16), 'icon', q.icon, 'frame', indiz.face_frame(q.save), 'star', indiz.num(q.save->'heroes'->q.icon->'star'), 'kills', indiz.num(q.save->'kills'), 'best', q.stage, 'dmg', q.dmg, 'team', indiz.stage_team(q.save)) order by q.dmg desc, q.email), '[]'::jsonb) from (
    select x.email, x.dmg, m.save, m.best as stage, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz.raid_hits x join indiz.members m on m.email = x.email
      where x.week = $1 and x.dmg > 0 and m.save is not null and m.banned is null and not m.hidden order by x.dmg desc, x.email limit 50) q $$;
-- หน้าบอสโลก: สถานะและอันดับ 50 คนแรก  ส่งเฉพาะชื่อ รูป ดาว ทีมลงด่าน ห้ามส่งอีเมล
-- lite = เกมรุ่นใหม่: ไม่ส่งอันดับ (โหลดด้วย indiz_rank ใน arena.sql เมื่อเปิดดู)  ไม่ส่ง lite = แบบเต็ม ผู้เล่น AI ใช้อยู่ ห้ามเอาออก
drop function if exists public.indiz_raid(text);
create or replace function public.indiz_raid(token text, lite boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits;
begin
  perform indiz.limit_hits('raid:' || u.email, 120);
  if u.best <= 20 then perform indiz.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz.raid_row(u.email);
  if $2 then return indiz.raid_state(a); end if;
  return indiz.raid_state(a) || jsonb_build_object('top', indiz.board('raid:' || a.week, format('select indiz.raid_list(%L)', a.week), u.email, jsonb_build_object('dmg', a.dmg), 'dmg', 'none'));
end $$;

-- กดสู้: เสียสิทธิ์ทันที แล้วได้ seed ไปคิดผล  เรียกจาก indiz_raid_open และผู้เล่น AI เท่านั้น
create or replace function public.indiz_raid_fight(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; m uuid := gen_random_uuid(); s int := floor(random() * 2000000000)::int;
begin
  if u.best <= 20 then perform indiz.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz.raid_row(u.email); if a.n >= 3 then perform indiz.bad(409, 'วันนี้ครบแล้ว กลับมาใหม่พรุ่งนี้'); end if;
  update indiz.raid_hits x set n = x.n + 1, match = m, seed = s where x.email = u.email and x.week = a.week;
  return jsonb_build_object('match', m, 'seed', s, 'n', a.n + 1);
end $$;

-- เริ่มสู้จาก Edge Function: key = รหัสที่เกมสุ่มมา 1 ครั้งต่อไฟต์ ส่งซ้ำได้ (สู้จบแล้วได้ผลเดิม แม้ข้ามสัปดาห์) ไม่เสียสิทธิ์ซ้ำ  ทีมอ่านจากเซฟบนเซิร์ฟเวอร์ team = ลำดับทีมที่เลือก (ใช้เฉพาะตัวที่มีในเซฟ)
create or replace function public.indiz_raid_open(token text, key uuid, team jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; o indiz.raid_hits; mine jsonb;
begin
  perform indiz.limit_hits('raidgo:' || u.email, 60);
  if $2 is null or jsonb_typeof($3) is distinct from 'array' then perform indiz.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  a := indiz.raid_row(u.email);
  select x.* into o from indiz.raid_hits x where x.email = u.email and x.last->>'match' = $2::text limit 1; if o.email is not null then return jsonb_build_object('done', indiz.raid_state(a) || o.last); end if;
  mine := indiz.arena_team(u.save || jsonb_build_object('arena', jsonb_build_object('def', $3)));
  if mine is null or mine->'team' = '[]'::jsonb then perform indiz.bad(400, 'ทีมนี้ยังไม่มีฮีโร่'); end if;
  if a.match is distinct from $2 then
    perform public.indiz_raid_fight($1);
    update indiz.raid_hits x set match = $2 where x.email = u.email and x.week = a.week returning * into a;
  end if;
  return jsonb_build_object('match', a.match, 'seed', a.seed, 'week', a.week, 'me', mine);
end $$;

-- ส่งดาเมจของครั้งที่กดสู้ไว้ (ครั้งละ 1 หน ส่งซ้ำได้ผลเดิม)  hit = ดาเมจของครั้งนี้หลังตัดเพดาน
create or replace function public.indiz_raid_end(token text, match uuid, dmg bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; d bigint := least(600000, greatest(0, coalesce($3, 0)));
begin
  a := indiz.raid_row(u.email); if a.last->>'match' = $2::text then return indiz.raid_state(a) || a.last; end if;
  if a.match is null or a.match is distinct from $2 then perform indiz.bad(404, 'ไม่พบการสู้ครั้งนี้'); end if;
  update indiz.raid_hits x set dmg = x.dmg + d, best = greatest(x.best, d), match = null, last = jsonb_build_object('match', $2, 'hit', d) where x.email = u.email and x.week = a.week returning * into a;
  update indiz.raid r set total = r.total + d where r.week = a.week;
  return indiz.raid_state(a) || a.last;
end $$;

revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_raid(text, boolean) from public;
grant execute on function public.indiz_raid(text, boolean) to anon;
-- เริ่มสู้และส่งดาเมจได้เฉพาะเซิร์ฟเวอร์ (Supabase ให้สิทธิ์ anon กับฟังก์ชันใหม่เอง จึงต้องถอนตรงๆ)
revoke all on function public.indiz_raid_open(text, uuid, jsonb), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) from public, anon, authenticated;
grant execute on function public.indiz_raid_open(text, uuid, jsonb), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) to service_role;
