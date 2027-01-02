-- อารีน่าของ Indiz Idle บน Supabase: คู่ต่อสู้ คะแนน อันดับรายสัปดาห์ และจำกัดจำนวนครั้งที่สู้
-- วิธีใช้: รัน setup.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- ตัวเลขต้องตรงกับ DATA.arena ใน game/core.js: ตั้งต้น 900 ต่ำสุด 800 สะสมสิทธิ์ได้ 10 ครั้ง คืนชั่วโมงละ 1 (cap กับ every) เปิดเมื่อผ่านด่าน 10
-- ผลแพ้ชนะคิดที่ Edge Function `arena` (supabase/functions/arena/) เครื่องผู้เล่นเรียก indiz_arena_open/fight/end เองไม่ได้ มีสิทธิ์เฉพาะ service_role
-- ยังปลอมได้ผ่านเซฟ (ดาวกับรูนมาจากเครื่องผู้เล่น) จึงยังห้ามผูกรางวัลใหญ่กับอันดับ
create table if not exists indiz.arena (
  email text primary key references indiz.members on delete cascade, id uuid not null unique default gen_random_uuid(), -- id = รหัสที่ส่งให้ผู้เล่นอื่นแทนอีเมล
  week date not null, pts int not null default 900, win int not null default 0, lose int not null default 0, day date not null, n int not null default 0,
  match uuid, seed int, foe text, foe_pts int); -- match = ครั้งที่กดสู้แล้วแต่ยังไม่ส่งผล
alter table indiz.arena add column if not exists n_at timestamptz not null default now(); -- n = สิทธิ์ที่ใช้ไปและยังไม่คืน, n_at = เวลาที่เริ่มนับคืนครั้งถัดไป
alter table indiz.arena add column if not exists bots jsonb, add column if not exists bot int, add column if not exists last jsonb, add column if not exists seen uuid[]; -- seen = คู่ชุดล่าสุดที่เสนอไป, bots = คู่ซ้อมที่เสนอไว้ [[seed, คะแนน], ...], bot = seed ของคู่ซ้อมที่กำลังสู้, last = ผลครั้งล่าสุด (ส่งซ้ำแล้วได้ผลเดิม)
create table if not exists indiz.fights (
  id bigint generated always as identity primary key, email text not null references indiz.members on delete cascade, foe text not null references indiz.members on delete cascade,
  day date not null, win boolean not null, delta int not null, foe_delta int not null, at timestamptz not null default now());
create index if not exists arena_week on indiz.arena (week, pts desc);
create index if not exists fights_email on indiz.fights (email, day);
create index if not exists fights_foe on indiz.fights (foe, id);
alter table indiz.arena enable row level security;
alter table indiz.fights enable row level security;

-- วันและวันจันทร์ของสัปดาห์ตามเวลาไทย ขึ้นวันใหม่ตอน 23:00 (บวก 1 ชั่วโมง ต้องตรงกับ DATA.resetHour ใน core.js)
create or replace function indiz.arena_now(out d date, out w date) language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Bangkok' + interval '1 hour')::date, date_trunc('week', now() at time zone 'Asia/Bangkok' + interval '1 hour')::date $$;
-- คะแนนของสัปดาห์นี้ (แถวของสัปดาห์เก่า = ขยับกลับเข้าหา 900 ครึ่งทาง)
create or replace function indiz.arena_pts(a indiz.arena, w date) returns int language sql immutable set search_path = '' as $$
  select case when a.week = w then a.pts else floor((a.pts + 900) / 2.0)::int end $$;
-- แถวของผู้เล่นที่ปรับวันและสัปดาห์แล้ว (ล็อกแถวไว้)
create or replace function indiz.arena_row(who text) returns indiz.arena language plpgsql set search_path = '' as $$
declare a indiz.arena; t record;
begin
  select * into t from indiz.arena_now();
  insert into indiz.arena (email, week, day) values (who, t.w, t.d) on conflict (email) do nothing;
  update indiz.arena x set pts = indiz.arena_pts(x, t.w), win = case when x.week = t.w then x.win else 0 end, lose = case when x.week = t.w then x.lose else 0 end, week = t.w,
    n = greatest(0, x.n - floor(extract(epoch from now() - x.n_at) / 3600)::int), day = t.d,
    n_at = case when x.n <= floor(extract(epoch from now() - x.n_at) / 3600) then now() else x.n_at + floor(extract(epoch from now() - x.n_at) / 3600) * interval '1 hour' end where x.email = who returning * into a;
  return a;
end $$;
-- ทีมตั้งรับจากเซฟ: เฉพาะชื่อ รูป ดาว และรูนที่ทีมใส่อยู่  ห้ามส่งอีเมลหรือช่องอื่นในเซฟ
create or replace function indiz.arena_team(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with t as (select e.k, min(e.i) as i from jsonb_array_elements_text(case when jsonb_typeof(s->'arena'->'def') = 'array' and s->'arena'->'def' <> '[]'::jsonb then s->'arena'->'def'
      when jsonb_typeof(s->'team') = 'array' then s->'team' else '[]'::jsonb end) with ordinality as e(k, i) where jsonb_typeof(s->'heroes'->e.k) = 'object' group by e.k order by 2 limit 4)
  select jsonb_build_object('name', left(coalesce(s->>'name', ''), 16), 'icon', left(coalesce(s->>'icon', ''), 20), 'team', (select coalesce(jsonb_agg(t.k order by t.i), '[]'::jsonb) from t),
    'heroes', (select coalesce(jsonb_object_agg(t.k, jsonb_build_object('star', indiz.num(s->'heroes'->t.k->'star'))), '{}'::jsonb) from t),
    'runes', (select coalesce(jsonb_agg(r.v), '[]'::jsonb) from (select v from jsonb_array_elements(case when jsonb_typeof(s->'runes'->'list') = 'array' then s->'runes'->'list' else '[]'::jsonb end) v
      where v->>'by' in (select t.k from t) limit 24) r)) $$;

-- ทีมเดิมแต่รูนย่อ (ผู้ใช้ให้ลดข้อมูลหน้าอารีน่า 2027-01-02) ใช้คิดเลขพลังบนการ์ดเท่านั้น ตอนสู้ indiz_arena_open ส่งรูนเต็มให้
-- รูน 1 เม็ด = [ลำดับคนใส่ใน team, ช่อง, ชุด, ดาว, เลขบวก, g, [ออปชัน, ค่า, ทอย, ...], แถว 4 (มีเฉพาะบางเม็ด)]  แกะด้วย thick() ใน game/arena.js แก้ที่หนึ่งต้องแก้อีกที่
create or replace function indiz.arena_thin(t jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select t || jsonb_build_object('runes', (select coalesce(jsonb_agg(jsonb_build_array(w.i - 1, indiz.num(v->'at'), v->'set', indiz.num(v->'star'), indiz.num(v->'lv'), indiz.num(v->'g'),
      (select coalesce(jsonb_agg(y.e order by q.i, y.j), '[]'::jsonb) from jsonb_array_elements(case when jsonb_typeof(v->'sub') = 'array' then v->'sub' else '[]'::jsonb end) with ordinality as q(e, i),
        lateral (values (1, q.e->0), (2, case when jsonb_typeof(q.e->1) = 'number' then to_jsonb(round((q.e->>1)::numeric, 5)) else '0'::jsonb end), (3, to_jsonb(indiz.num(q.e->2)))) as y(j, e) where q.i <= 3))
      || case when jsonb_typeof(v->'x') = 'array' then jsonb_build_array(v->'x') else '[]'::jsonb end order by r.i), '[]'::jsonb)
    from jsonb_array_elements(t->'runes') with ordinality as r(v, i) join jsonb_array_elements_text(t->'team') with ordinality as w(k, i) on w.k = v->>'by')) $$;

-- อันดับอารีน่าของสัปดาห์ w 50 คนแรก (who = คนที่ขอดู) ส่งทีมเฉพาะ id ดาว และรูนแบบไม่มีออปชัน (indiz.rune_look ใน setup.sql)
-- arena_list มีช่อง email ใช้ผ่าน arena_top เท่านั้น ซึ่งจำไว้ใช้ร่วมกัน (indiz.board ใน setup.sql)
create or replace function indiz.arena_list(w date) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.save->>'name', ''), 16), 'icon', q.icon, 'frame', indiz.face_frame(q.save), 'star', indiz.num(q.save->'heroes'->q.icon->'star'), 'pts', q.pts, 'win', q.win, 'lose', q.lose,
    'team', (select coalesce(jsonb_agg(jsonb_build_object('id', e.k, 'star', q.t->'heroes'->e.k->'star', 'runes', indiz.rune_look(q.t->'runes', e.k)) order by e.i), '[]'::jsonb) from jsonb_array_elements_text(q.t->'team') with ordinality as e(k, i))) order by q.pts desc, q.win desc, q.email), '[]'::jsonb) from (
    select x.*, m.save, indiz.arena_team(m.save) as t, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz.arena x join indiz.members m on m.email = x.email
      where x.week = w and x.win + x.lose > 0 and m.save is not null and m.banned is null and not m.hidden order by x.pts desc, x.win desc, x.email limit 50) q $$;
create or replace function indiz.arena_top(who text, w date) returns jsonb language sql set search_path = '' as $$
  select indiz.board('arena:' || $2, format('select indiz.arena_list(%L)', $2), $1, (select jsonb_build_object('pts', x.pts, 'win', x.win, 'lose', x.lose) from indiz.arena x where x.email = $1 and x.week = $2), 'pts', 'win') $$;
-- หน้าอารีน่า: คะแนนของเรา คู่ 6 คน (DATA.arena.foes) สุ่มจากคนที่คะแนนใกล้สุด 12 คน (DATA.arena.pool) คนที่ไม่อยู่ในชุดก่อนมาก่อน (ไม่ซ้ำคนที่สู้ไปแล้ววันนี้) อันดับ 50 คนแรก และประวัติ
-- lite = เกมรุ่นใหม่: รูนของคู่เป็นแบบย่อ และไม่ส่งอันดับ (โหลดด้วย indiz_rank เมื่อเปิดดู)  ไม่ส่ง lite = แบบเต็ม ผู้เล่น AI ใช้อยู่ ห้ามเอาออก
drop function if exists public.indiz_arena(text);
create or replace function public.indiz_arena(token text, lite boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.arena; foes jsonb; top jsonb; log jsonb; pos bigint; b jsonb;
begin
  perform indiz.limit_hits('arena:' || u.email, 120);
  if u.best <= 10 then perform indiz.bad(400, 'ผ่านด่าน 1-10 ก่อน'); end if;
  a := indiz.arena_row(u.email);
  insert into indiz.arena (email, week, day) select m.email, a.week, a.day from indiz.members m where m.best > 10 and m.save is not null and not exists (select 1 from indiz.arena x where x.email = m.email)
    for no key update of m skip locked on conflict (email) do nothing; -- คนที่ยังไม่เคยเข้าอารีน่าก็เป็นคู่ได้ (ข้ามคนที่กำลังเล่นอยู่พอดี กันล็อกชนกัน)
  select coalesce(jsonb_agg(indiz.arena_team(q.save) || jsonb_build_object('id', q.id, 'pts', q.p) order by q.p), '[]'::jsonb) into foes from (select n.* from (
    select m.save, x.id, indiz.arena_pts(x, a.week) as p from indiz.arena x join indiz.members m on m.email = x.email
      where x.email <> u.email and m.save is not null and m.banned is null and not m.hidden and not exists (select 1 from indiz.fights f where f.email = u.email and f.day = a.day and f.foe = x.email)
      order by abs(indiz.arena_pts(x, a.week) - a.pts), random() limit 12) n order by coalesce(n.id = any(a.seen), false), random() limit 6) q;
  -- คู่ซ้อม 6 คน ไล่จากง่ายไปยาก (DATA.arena.bots): seed มาจากที่นี่ เลือกคู่ซ้อมอ่อนๆ เองไม่ได้
  select jsonb_agg(jsonb_build_array(floor(random() * 1000000000)::int, greatest(800, a.pts + d)) order by d) into b from unnest(array[-100, -60, -20, 20, 60, 100]) d;
  update indiz.arena x set bots = b, seen = array(select (e->>'id')::uuid from jsonb_array_elements(foes) e) where x.email = u.email;
  select count(*) + 1 into pos from indiz.arena x join indiz.members m on m.email = x.email where x.week = a.week and x.win + x.lose > 0 and x.pts > a.pts and m.banned is null and not m.hidden;
  if $2 then foes := (select coalesce(jsonb_agg(indiz.arena_thin(e) order by i), '[]'::jsonb) from jsonb_array_elements(foes) with ordinality as t(e, i)); else top := indiz.arena_top(u.email, a.week); end if;
  -- def = เขามาบุกเรา  win และ delta มองจากฝั่งเรา
  select coalesce(jsonb_agg(jsonb_build_object('name', left(coalesce(q.name, ''), 16), 'def', q.def, 'win', q.win, 'delta', q.delta) order by q.id desc), '[]'::jsonb) into log from (
    select f.id, f.foe = u.email as def, m.save->>'name' as name, f.win <> (f.foe = u.email) as win, case when f.foe = u.email then f.foe_delta else f.delta end as delta
      from indiz.fights f join indiz.members m on m.email = case when f.foe = u.email then f.email else f.foe end where f.email = u.email or f.foe = u.email order by f.id desc limit 10) q;
  return jsonb_build_object('pts', a.pts, 'win', a.win, 'lose', a.lose, 'n', a.n, 'wait', case when a.n > 0 then greatest(1, ceil(3600 - extract(epoch from now() - a.n_at))::int) else 0 end, 'rank', case when a.win + a.lose > 0 then pos end, 'foes', foes, 'bots', b, 'log', log) || case when $2 then '{}'::jsonb else jsonb_build_object('top', top) end;
end $$;

-- กดสู้: เสียสิทธิ์ทันที แล้วได้ seed ไปคิดผล  foe = null คือคู่ซ้อม (pts = คะแนนของคู่ซ้อม)  เรียกจาก indiz_arena_open และผู้เล่น AI เท่านั้น
create or replace function public.indiz_arena_fight(token text, foe uuid, pts int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.arena; f indiz.arena; m uuid := gen_random_uuid(); s int := floor(random() * 2000000000)::int;
begin
  if u.best <= 10 then perform indiz.bad(400, 'ผ่านด่าน 1-10 ก่อน'); end if;
  a := indiz.arena_row(u.email); if a.n >= 10 then perform indiz.bad(409, 'สิทธิ์หมดแล้ว ได้คืนชั่วโมงละ 1 ครั้ง'); end if;
  if $2 is not null then
    select x.* into f from indiz.arena x join indiz.members q on q.email = x.email where x.id = $2 and x.email <> u.email and q.banned is null and not q.hidden and q.save is not null;
    if f.email is null or exists (select 1 from indiz.fights q where q.email = u.email and q.foe = f.email and q.day = a.day) then perform indiz.bad(404, 'คู่นี้สู้ไม่ได้แล้ว เลือกคู่ใหม่'); end if;
  end if;
  update indiz.arena x set n = x.n + 1, match = m, seed = s, bot = null, foe = f.email,
    foe_pts = case when f.email is null then least(greatest(coalesce($3, a.pts), a.pts - 150, 800), a.pts + 150) else indiz.arena_pts(f, a.week) end where x.email = u.email;
  return jsonb_build_object('match', m, 'seed', s, 'n', a.n + 1);
end $$;

-- เริ่มสู้จาก Edge Function: key = รหัสที่เกมสุ่มมา 1 ครั้งต่อไฟต์ ส่งซ้ำได้ (สู้จบแล้วได้ผลเดิม ยังไม่จบได้คู่เดิม) ไม่เสียสิทธิ์ซ้ำ
-- ทีมทั้งสองฝั่งอ่านจากเซฟบนเซิร์ฟเวอร์ team = ลำดับทีมบุกที่เลือก (ใช้เฉพาะตัวที่มีในเซฟ)  bot = seed ของคู่ซ้อมที่เสนอไว้
create or replace function public.indiz_arena_open(token text, key uuid, foe uuid, bot int, team jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.arena; p int; mine jsonb; them jsonb;
begin
  perform indiz.limit_hits('arenago:' || u.email, 60);
  if $2 is null or jsonb_typeof($5) is distinct from 'array' then perform indiz.bad(400, 'ข้อมูลไม่ถูกต้อง'); end if;
  a := indiz.arena_row(u.email);
  if a.last->>'match' = $2::text then return jsonb_build_object('done', a.last); end if;
  mine := indiz.arena_team(u.save || jsonb_build_object('arena', jsonb_build_object('def', $5)));
  if mine is null or mine->'team' = '[]'::jsonb then perform indiz.bad(400, 'ทีมนี้ยังไม่มีฮีโร่'); end if;
  if a.match is distinct from $2 then
    if $3 is null then
      select (e->>1)::int into p from jsonb_array_elements(coalesce(a.bots, '[]'::jsonb)) e where (e->>0)::int = $4 limit 1;
      if p is null then perform indiz.bad(404, 'คู่นี้สู้ไม่ได้แล้ว เลือกคู่ใหม่'); end if;
    end if;
    perform public.indiz_arena_fight($1, $3, p);
    update indiz.arena x set match = $2, bot = case when $3 is null then $4 end where x.email = u.email returning * into a;
  end if;
  if a.foe is not null then select indiz.arena_team(m.save) || jsonb_build_object('id', x.id) into them from indiz.members m join indiz.arena x on x.email = m.email where m.email = a.foe; end if;
  return jsonb_build_object('match', a.match, 'seed', a.seed, 'n', a.n, 'me', mine || jsonb_build_object('pts', a.pts), 'foe', them || jsonb_build_object('pts', a.foe_pts), 'bot', a.bot, 'foe_pts', a.foe_pts);
end $$;

-- ส่งผลของครั้งที่กดสู้ไว้ (ครั้งละ 1 หน ส่งซ้ำได้ผลเดิม) สูตรคะแนนตรงกับ arenaDelta ใน game/core.js
create or replace function public.indiz_arena_end(token text, match uuid, win boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); a indiz.arena; d int; fd int := 0; who text; w boolean := coalesce($3, false);
begin
  a := indiz.arena_row(u.email); if a.last->>'match' = $2::text then return a.last; end if;
  if a.match is null or a.match is distinct from $2 then perform indiz.bad(404, 'ไม่พบการสู้ครั้งนี้'); end if;
  d := case when w then greatest(10, least(30, 20 + (a.foe_pts - a.pts) / 20)) else greatest(800 - a.pts, -greatest(5, least(15, 10 - (a.foe_pts - a.pts) / 40))) end;
  update indiz.arena x set pts = x.pts + d, win = x.win + case when w then 1 else 0 end, lose = x.lose + case when w then 0 else 1 end, match = null, foe = null, bot = null, last = jsonb_build_object('match', a.match, 'win', w, 'pts', x.pts + d, 'delta', d) where x.email = u.email;
  if a.foe is not null then -- ฝ่ายรับ: กันได้ +5 กันไม่ได้ -5
    select x.email into who from indiz.arena x where x.email = a.foe for update skip locked; -- ถ้าอีกฝั่งกำลังส่งผลอยู่พอดี ข้ามคะแนนฝ่ายรับ กันรอกันไปมา
    if who is not null then fd := case when w then -5 else 5 end;
      update indiz.arena x set pts = greatest(800, indiz.arena_pts(x, a.week) + fd), win = case when x.week = a.week then x.win else 0 end, lose = case when x.week = a.week then x.lose else 0 end, week = a.week where x.email = a.foe; end if;
    insert into indiz.fights (email, foe, day, win, delta, foe_delta) select u.email, a.foe, a.day, w, d, fd where exists (select 1 from indiz.members q where q.email = a.foe);
    delete from indiz.fights where at < now() - interval '14 days';
  end if;
  return jsonb_build_object('match', a.match, 'win', w, 'pts', a.pts + d, 'delta', d);
end $$;

-- 50 คนที่ขึ้นหอคอยได้สูงสุด (มีช่อง email ใช้ผ่าน indiz.board เท่านั้น)
create or replace function indiz.tower_list() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('email', q.email, 'name', left(coalesce(q.s->>'name', ''), 16), 'icon', q.icon, 'frame', indiz.face_frame(q.s), 'star', indiz.num(q.s->'heroes'->q.icon->'star'), 'kills', indiz.num(q.s->'kills'), 'best', q.best, 'f', q.f,
    'team', indiz.stage_team(jsonb_build_object('heroes', q.s->'heroes', 'runes', q.s->'runes', 'team', q.s->'used'->'tower'))) order by q.f desc, q.best desc, q.seen desc), '[]'::jsonb) from (
    select m.email, m.best, m.seen, m.save as s, least(indiz.num(m.save->'tower'), 200) as f, left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as icon from indiz.members m
      where m.save is not null and m.banned is null and not m.hidden and indiz.num(m.save->'tower') > 0 order by f desc, m.best desc, m.seen desc limit 50) q $$;
-- หน้าอันดับผู้เล่น แท็บหอคอยและอารีน่า (แท็บด่านใช้ indiz_map) ดูได้แม้ยังไม่ปลดล็อกอารีน่า  f = ชั้นที่ผ่านแล้ว ทีมหอคอย = ทีมที่ผ่านชั้นล่าสุด (save.used.tower)
create or replace function public.indiz_rank(token text, kind text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); w date;
begin
  perform indiz.limit_hits('rank:' || u.email, 120);
  if $2 = 'arena' then return jsonb_build_object('list', indiz.arena_top(u.email, (select n.w from indiz.arena_now() n))); end if;
  if $2 = 'raid' then -- ดาเมจบอสโลกสัปดาห์นี้ (raid_list ใน raid.sql) ใช้ตารางที่จำไว้ร่วมกับ indiz_raid
    select n.w into w from indiz.arena_now() n;
    return jsonb_build_object('list', indiz.board('raid:' || w, format('select indiz.raid_list(%L)', w), u.email, (select jsonb_build_object('dmg', x.dmg) from indiz.raid_hits x where x.email = u.email and x.week = w), 'dmg', 'none'));
  end if;
  if $2 is distinct from 'tower' then perform indiz.bad(400, 'ไม่มีอันดับนี้'); end if;
  return jsonb_build_object('list', indiz.board('tower', 'select indiz.tower_list()', u.email, jsonb_build_object('f', least(indiz.num(u.save->'tower'), 200), 'best', u.best), 'f', 'best'));
end $$;

revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_arena(text, boolean), public.indiz_rank(text, text) from public;
grant execute on function public.indiz_arena(text, boolean), public.indiz_rank(text, text) to anon;
-- เริ่มสู้และส่งผลได้เฉพาะเซิร์ฟเวอร์ (Supabase ให้สิทธิ์ anon กับฟังก์ชันใหม่เอง จึงต้องถอนตรงๆ)
revoke all on function public.indiz_arena_open(text, uuid, uuid, int, jsonb), public.indiz_arena_fight(text, uuid, int), public.indiz_arena_end(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.indiz_arena_open(text, uuid, uuid, int, jsonb), public.indiz_arena_fight(text, uuid, int), public.indiz_arena_end(text, uuid, boolean) to service_role;
