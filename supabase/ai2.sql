-- ผู้เล่น AI ของเซิร์ฟเวอร์ 2  ไฟล์นี้สร้างจาก supabase/make_server2.js ห้ามแก้เอง (รันหลัง server2.sql และต้อง deploy ai-play รุ่นที่รู้จัก db ก่อน)
-- ผู้เล่น AI ที่เล่นเองบนเซิร์ฟเวอร์ (รันหลัง setup.sql arena.sql raid.sql และ admin.sql รันซ้ำได้ เซฟเดิมไม่หาย)  สมองอยู่ใน supabase/functions/ai-play/
-- ชื่อต้องขึ้นต้นด้วย "AI " เสมอ ผู้เล่นจะได้รู้ว่าไม่ใช่คนจริง  อีเมลลงท้าย @ai.indiz จึงไม่มีใครล็อกอินได้
-- หยุดตัวเดียว: ระงับในหน้าแอดมิน   หยุดทั้งหมด: select cron.unschedule('indiz2-ai');   ลบทั้งหมด: delete from indiz2.members where email like '%@ai.indiz';
-- ไฟล์นี้เป็นต้นแบบของ ai2.sql ด้วย (แก้แล้วรัน node supabase/make_server2.js)  plays = ช่วงที่เล่นต่อวัน [[เริ่มนาทีที่เท่าไรของวันตามเวลาไทย, นานกี่นาที]] เลื่อนวันละไม่เกิน 40 นาทีเอง ห้ามข้ามเที่ยงคืน
create table if not exists indiz2.ai (email text primary key references indiz2.members on delete cascade, name text not null check (name like 'AI %'), plays jsonb not null, ran timestamptz);
create table if not exists indiz2.ai_key (one boolean primary key default true check (one), key text not null);
alter table indiz2.ai add column if not exists style text not null default ''; -- สไตล์การเล่น ดู STYLES ใน functions/ai-play/play.mjs (ว่าง = แบบกลางๆ)
alter table indiz2.ai enable row level security;
alter table indiz2.ai_key enable row level security;
insert into indiz2.ai_key (key) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
-- รายชื่อเริ่ม
insert into indiz2.members (email) values ('ai1@ai.indiz'), ('ai2@ai.indiz'), ('ai3@ai.indiz'), ('ai4@ai.indiz'), ('ai5@ai.indiz'), ('ai6@ai.indiz'), ('ai7@ai.indiz'), ('ai8@ai.indiz'), ('ai9@ai.indiz'), ('ai10@ai.indiz') on conflict do nothing;
insert into indiz2.ai (email, name, style, plays) values
  ('ai1@ai.indiz', 'AI นักลุยด่าน', 'stage', '[[0,60],[420,980]]'),
  ('ai2@ai.indiz', 'AI นักไต่หอ', 'tower', '[[360,1040]]'),
  ('ai3@ai.indiz', 'AI เจ้าสังเวียน', 'arena', '[[0,90],[480,920]]'),
  ('ai4@ai.indiz', 'AI นักล่าบอส', 'raid', '[[420,980]]'),
  ('ai5@ai.indiz', 'AI นักตีบวก', 'rune', '[[0,60],[480,920]]'),
  ('ai6@ai.indiz', 'AI คนรักเดียว', 'solo', '[[0,120],[540,860]]'),
  ('ai7@ai.indiz', 'AI นักสะสม', 'collect', '[[390,1010]]'),
  ('ai8@ai.indiz', 'AI นักออมเพชร', 'save', '[[0,60],[450,950]]'),
  ('ai9@ai.indiz', 'AI ชาวสมุทร', 'water', '[[0,240],[600,800]]'),
  ('ai10@ai.indiz', 'AI สายชิล', 'chill', '[[600,800]]')
  on conflict (email) do update set name = excluded.name, style = excluded.style, plays = excluded.plays;
-- รายชื่อจบ

create or replace function indiz2.ai_on(who text, plays jsonb, t timestamptz) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from jsonb_array_elements(plays) p, (select t at time zone 'Asia/Bangkok' as l) x, lateral (select extract(epoch from x.l::time) / 60 - abs(hashtext(who || x.l::date::text) % 5) * 10 as m) y
    where y.m >= (p->>0)::int and y.m < (p->>0)::int + (p->>1)::int) $$;
create or replace function indiz2.ai_check(k text) returns void language plpgsql set search_path = '' as $$
begin if not exists (select 1 from indiz2.ai_key x where x.key = k) then perform indiz2.bad(401, 'รหัสไม่ถูกต้อง'); end if; end $$;

-- ขอเล่น 1 รอบ (10 นาที): ได้เซฟ จดหมายที่ยังไม่รับ และ token ใหม่ของรอบนี้ (ใช้เรียกอารีน่าและบอสโลกด้วยสิทธิ์เท่าผู้เล่น)  null = ยังไม่ถึงเวลา เพิ่งเล่นไป หรือถูกระงับ  ตัวที่ยังไม่เคยเล่นเริ่มได้ทันที
create or replace function public.indiz2_ai_take(key text, who text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a indiz2.ai; m indiz2.members; t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform indiz2.ai_check($1);
  update indiz2.ai x set ran = now() from indiz2.members q where x.email = $2 and q.email = x.email and q.banned is null and (x.ran is null or x.ran < now() - interval '8 minutes' and (q.save is null or indiz2.ai_on(x.email, x.plays, now()))) returning x.* into a;
  if a.email is null then return null; end if;
  update indiz2.members q set token = encode(sha256(convert_to(t, 'UTF8')), 'hex') where q.email = a.email returning q.* into m;
  return jsonb_build_object('email', a.email, 'name', a.name, 'style', a.style, 'min', 10, 'now', floor(extract(epoch from now()) * 1000), 'save', m.save, 'token', t, 'banners', indiz2.banner_list(),
    'mail', (select coalesce(jsonb_agg(to_jsonb(x) - 'email' - 'by' - 'done' order by x.id), '[]'::jsonb) from indiz2.mail x where x.email = a.email and x.done is null and (x.until is null or x.until > now())));
end $$;
create or replace function public.indiz2_ai_put(key text, who text, save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s jsonb := $3; n text;
begin
  perform indiz2.ai_check($1); select x.name into n from indiz2.ai x where x.email = $2; if n is null then perform indiz2.bad(404, 'ไม่ใช่ผู้เล่น AI'); end if;
  -- ล้างเซฟทั้งเซิร์ฟเวอร์ระหว่างที่รอบนี้ยังเล่นอยู่ (wipe.sql ตั้ง ran ว่าง): เซฟนี้เป็นของรอบก่อน ไม่เก็บ  ล็อกแถวก่อนเช็กเสมอ
  perform 1 from indiz2.members m where m.email = $2 for no key update; if exists (select 1 from indiz2.ai x where x.email = $2 and x.ran is null) then perform indiz2.bad(410, 'เซฟนี้เป็นของรอบก่อน ใช้ต่อไม่ได้'); end if;
  if jsonb_typeof(s) is distinct from 'object' or s->>'v' is distinct from '1' or jsonb_typeof(s->'heroes') is distinct from 'object' or coalesce(s->>'best', '') !~ '^[1-9][0-9]{0,5}$' or length(s::text) > 300000 then perform indiz2.bad(400, 'เซฟไม่ถูกต้อง'); end if;
  s := s || jsonb_build_object('name', n, 'era', indiz2.era()); perform indiz2.daily($2);
  update indiz2.members m set save = s, best = (s->>'best')::int, seen = now() where m.email = $2;
  if jsonb_typeof(s->'mail') = 'array' then update indiz2.mail x set done = now() where x.email = $2 and x.done is null and s->'mail' @> to_jsonb(x.id); end if;
  return '{"ok": true}'::jsonb;
end $$;
revoke all on all functions in schema indiz2 from public;
revoke all on function public.indiz2_ai_take(text, text), public.indiz2_ai_put(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.indiz2_ai_take(text, text), public.indiz2_ai_put(text, text, jsonb),
  public.indiz2_arena(text, boolean), public.indiz2_arena_fight(text, uuid, int), public.indiz2_arena_end(text, uuid, boolean), public.indiz2_raid(text, boolean), public.indiz2_raid_fight(text), public.indiz2_raid_end(text, uuid, bigint) to service_role;
notify pgrst, 'reload schema';

-- ตัวละ 1 รอบทุก 10 นาที แต่ละตัวได้นาทีของตัวเอง (no 0-9) เพราะตัวที่เรียกพร้อมกันใช้โควตา CPU ก้อนเดียวกัน รวมเกิน 2 วินาทีแล้วล่มทั้งกลุ่ม (รหัส 546)  จึงไม่ควรเกิน 10 ตัว
-- ไม่มีผู้เล่น AI = เลิกตั้งเวลา  (ฐานทดลองที่ไม่มี pg_cron ข้ามส่วนนี้)
create or replace function indiz2.ai_due(t timestamptz) returns setof text language sql stable set search_path = '' as $$
  select a.email from (select x.*, (row_number() over (order by length(x.email), x.email) - 1) % 10 as no from indiz2.ai x) a join indiz2.members m on m.email = a.email
    where a.no = extract(minute from t)::int % 10 and m.banned is null and (m.save is null or indiz2.ai_on(a.email, a.plays, t)) $$;
revoke all on function indiz2.ai_due(timestamptz) from public;
do $do$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then return; end if;
  create extension if not exists pg_cron; create extension if not exists pg_net;
  if not exists (select 1 from indiz2.ai) then perform cron.unschedule(j.jobname) from cron.job j where j.jobname = 'indiz2-ai'; return; end if;
  perform cron.schedule('indiz2-ai', '* * * * *', $c$
    select net.http_post(url := 'https://anbsrjorkfqbsrbtvlzk.supabase.co/functions/v1/ai-play', headers := jsonb_build_object('Content-Type', 'application/json', 'x-ai-key', (select k.key from indiz2.ai_key k)), body := jsonb_build_object('who', d, 'db', 'indiz2'), timeout_milliseconds := 20000)
    from indiz2.ai_due(now()) d $c$);
end $do$;
