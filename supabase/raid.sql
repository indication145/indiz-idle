-- บอสโลกของ Indiz Idle บน Supabase: เลือดบอสก้อนเดียวของทุกคนรายสัปดาห์ จำกัดจำนวนครั้งต่อวัน และอันดับดาเมจ
-- วิธีใช้: รัน setup.sql และ arena.sql ก่อน (ใช้ indiz.arena_now) แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตัวเลขต้องตรงกับ DATA.raid ใน game/core.js: เปิดเมื่อผ่านด่าน 20 วันละ 3 ครั้ง เลือดต่ำสุด 1000000 รับดาเมจต่อครั้งไม่เกิน 600000
-- ดาเมจคิดที่เครื่องผู้เล่น (seed มาจากที่นี่) จึงยังปลอมได้ถึงเพดาน ห้ามผูกรางวัลใหญ่กับอันดับจนกว่าเซิร์ฟเวอร์จะคิดผลเอง
create table if not exists indiz.raid (week date primary key, max bigint not null, total bigint not null default 0); -- max = เลือดบอสของสัปดาห์นั้น
create table if not exists indiz.raid_hits (
  email text not null references indiz.members on delete cascade, week date not null references indiz.raid, day date not null, n int not null default 0, dmg bigint not null default 0, best bigint not null default 0,
  match uuid, primary key (email, week)); -- match = ครั้งที่กดสู้แล้วแต่ยังไม่ส่งผล
create index if not exists raid_top on indiz.raid_hits (week, dmg desc);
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

-- หน้าบอสโลก: สถานะและอันดับ 50 คนแรก  ส่งเฉพาะชื่อ รูป ดาว ทีมลงด่าน ห้ามส่งอีเมล
create or replace function public.indiz_raid(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; top jsonb;
begin
  perform indiz.limit_hits('raid:' || u.email, 120);
  if u.best <= 20 then perform indiz.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz.raid_row(u.email);
  select coalesce(jsonb_agg(jsonb_build_object('name', left(coalesce(q.save->>'name', ''), 16), 'icon', q.icon, 'frame', indiz.face_frame(q.save), 'star', indiz.num(q.save->'heroes'->q.icon->'star'), 'kills', indiz.num(q.save->'kills'), 'best', q.stage, 'dmg', q.dmg, 'me', q.email = u.email, 'team', indiz.stage_team(q.save)) order by q.dmg desc, q.email), '[]'::jsonb) into top from (
    select x.email, x.dmg, m.save, m.best as stage, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz.raid_hits x join indiz.members m on m.email = x.email
      where x.week = a.week and x.dmg > 0 and m.save is not null and m.banned is null and not m.hidden order by x.dmg desc, x.email limit 50) q;
  return indiz.raid_state(a) || jsonb_build_object('top', top);
end $$;

-- กดสู้: เสียสิทธิ์ทันที แล้วได้ seed ไปคิดผล
create or replace function public.indiz_raid_fight(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; m uuid := gen_random_uuid();
begin
  if u.best <= 20 then perform indiz.bad(400, 'ผ่านด่าน 2-10 ก่อน'); end if;
  a := indiz.raid_row(u.email); if a.n >= 3 then perform indiz.bad(409, 'วันนี้ครบแล้ว กลับมาใหม่พรุ่งนี้'); end if;
  update indiz.raid_hits x set n = x.n + 1, match = m where x.email = u.email and x.week = a.week;
  return jsonb_build_object('match', m, 'seed', floor(random() * 2000000000)::int, 'n', a.n + 1);
end $$;

-- ส่งดาเมจของครั้งที่กดสู้ไว้ (ครั้งละ 1 หน)
create or replace function public.indiz_raid_end(token text, match uuid, dmg bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.raid_hits; d bigint := least(600000, greatest(0, coalesce($3, 0)));
begin
  a := indiz.raid_row(u.email); if a.match is null or a.match is distinct from $2 then perform indiz.bad(404, 'ไม่พบการสู้ครั้งนี้'); end if;
  update indiz.raid_hits x set dmg = x.dmg + d, best = greatest(x.best, d), match = null where x.email = u.email and x.week = a.week returning * into a;
  update indiz.raid r set total = r.total + d where r.week = a.week;
  return indiz.raid_state(a);
end $$;

revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_raid(text), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) from public;
grant execute on function public.indiz_raid(text), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) to anon;
