-- ผู้เล่น AI ที่เล่นเองบนเซิร์ฟเวอร์ (รันหลัง setup.sql arena.sql raid.sql และ admin.sql รันซ้ำได้ เซฟเดิมไม่หาย)  สมองอยู่ใน supabase/functions/ai-play/
-- ชื่อต้องขึ้นต้นด้วย "AI " เสมอ ผู้เล่นจะได้รู้ว่าไม่ใช่คนจริง  อีเมลลงท้าย @ai.indiz จึงไม่มีใครล็อกอินได้
-- หยุดตัวเดียว: ระงับในหน้าแอดมิน   หยุดทั้งหมด: select cron.unschedule('indiz-ai');   ลบทั้งหมด: delete from indiz.members where email like '%@ai.indiz';
-- ไฟล์นี้เป็นต้นแบบของ ai2.sql ด้วย (แก้แล้วรัน node supabase/make_server2.js)  plays = ช่วงที่เล่นต่อวัน [[เริ่มนาทีที่เท่าไรของวันตามเวลาไทย, นานกี่นาที]] เลื่อนวันละไม่เกิน 40 นาทีเอง ห้ามข้ามเที่ยงคืน
create table if not exists indiz.ai (email text primary key references indiz.members on delete cascade, name text not null check (name like 'AI %'), plays jsonb not null, ran timestamptz);
create table if not exists indiz.ai_key (one boolean primary key default true check (one), key text not null);
alter table indiz.ai add column if not exists style text not null default ''; -- สไตล์การเล่น ดู STYLES ใน functions/ai-play/play.mjs (ว่าง = แบบกลางๆ)
alter table indiz.ai enable row level security;
alter table indiz.ai_key enable row level security;
insert into indiz.ai_key (key) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
-- รายชื่อเริ่ม
-- เซิร์ฟเวอร์ 1 ไม่มีผู้เล่น AI แล้ว (ผู้ใช้ให้ลบ 2026-12-28)  เซิร์ฟเวอร์ 2 ใส่รายชื่อจาก make_server2.js แทนช่วงนี้
-- รายชื่อจบ

create or replace function indiz.ai_on(who text, plays jsonb, t timestamptz) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from jsonb_array_elements(plays) p, (select t at time zone 'Asia/Bangkok' as l) x, lateral (select extract(epoch from x.l::time) / 60 - abs(hashtext(who || x.l::date::text) % 5) * 10 as m) y
    where y.m >= (p->>0)::int and y.m < (p->>0)::int + (p->>1)::int) $$;
create or replace function indiz.ai_check(k text) returns void language plpgsql set search_path = '' as $$
begin if not exists (select 1 from indiz.ai_key x where x.key = k) then perform indiz.bad(401, 'รหัสไม่ถูกต้อง'); end if; end $$;

-- ขอเล่น 1 รอบ (10 นาที): ได้เซฟ จดหมายที่ยังไม่รับ และ token ใหม่ของรอบนี้ (ใช้เรียกอารีน่าและบอสโลกด้วยสิทธิ์เท่าผู้เล่น)  null = ยังไม่ถึงเวลา เพิ่งเล่นไป หรือถูกระงับ  ตัวที่ยังไม่เคยเล่นเริ่มได้ทันที
create or replace function public.indiz_ai_take(key text, who text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a indiz.ai; m indiz.members; t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform indiz.ai_check($1);
  update indiz.ai x set ran = now() from indiz.members q where x.email = $2 and q.email = x.email and q.banned is null and (x.ran is null or x.ran < now() - interval '8 minutes' and (q.save is null or indiz.ai_on(x.email, x.plays, now()))) returning x.* into a;
  if a.email is null then return null; end if;
  update indiz.members q set token = encode(sha256(convert_to(t, 'UTF8')), 'hex') where q.email = a.email returning q.* into m;
  return jsonb_build_object('email', a.email, 'name', a.name, 'style', a.style, 'min', 10, 'now', floor(extract(epoch from now()) * 1000), 'save', m.save, 'token', t, 'banners', indiz.banner_list(),
    'mail', (select coalesce(jsonb_agg(to_jsonb(x) - 'email' - 'by' - 'done' order by x.id), '[]'::jsonb) from indiz.mail x where x.email = a.email and x.done is null and (x.until is null or x.until > now())));
end $$;
create or replace function public.indiz_ai_put(key text, who text, save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s jsonb := $3; n text;
begin
  perform indiz.ai_check($1); select x.name into n from indiz.ai x where x.email = $2; if n is null then perform indiz.bad(404, 'ไม่ใช่ผู้เล่น AI'); end if;
  -- ล้างเซฟทั้งเซิร์ฟเวอร์ระหว่างที่รอบนี้ยังเล่นอยู่ (wipe.sql ตั้ง ran ว่าง): เซฟนี้เป็นของรอบก่อน ไม่เก็บ  ล็อกแถวก่อนเช็กเสมอ
  perform 1 from indiz.members m where m.email = $2 for no key update; if exists (select 1 from indiz.ai x where x.email = $2 and x.ran is null) then perform indiz.bad(410, 'เซฟนี้เป็นของรอบก่อน ใช้ต่อไม่ได้'); end if;
  if jsonb_typeof(s) is distinct from 'object' or s->>'v' is distinct from '1' or jsonb_typeof(s->'heroes') is distinct from 'object' or coalesce(s->>'best', '') !~ '^[1-9][0-9]{0,5}$' or length(s::text) > 300000 then perform indiz.bad(400, 'เซฟไม่ถูกต้อง'); end if;
  s := s || jsonb_build_object('name', n, 'era', indiz.era()); perform indiz.daily($2);
  update indiz.members m set save = s, best = (s->>'best')::int, seen = now() where m.email = $2;
  if jsonb_typeof(s->'mail') = 'array' then update indiz.mail x set done = now() where x.email = $2 and x.done is null and s->'mail' @> to_jsonb(x.id); end if;
  return '{"ok": true}'::jsonb;
end $$;
revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_ai_take(text, text), public.indiz_ai_put(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.indiz_ai_take(text, text), public.indiz_ai_put(text, text, jsonb),
  public.indiz_arena(text, boolean), public.indiz_arena_fight(text, uuid, int), public.indiz_arena_end(text, uuid, boolean), public.indiz_raid(text, boolean), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) to service_role;
notify pgrst, 'reload schema';

-- ตัวละ 1 รอบทุก 10 นาที แต่ละตัวได้นาทีของตัวเอง (no 0-9) เพราะตัวที่เรียกพร้อมกันใช้โควตา CPU ก้อนเดียวกัน รวมเกิน 2 วินาทีแล้วล่มทั้งกลุ่ม (รหัส 546)  จึงไม่ควรเกิน 10 ตัว
-- ไม่มีผู้เล่น AI = เลิกตั้งเวลา  (ฐานทดลองที่ไม่มี pg_cron ข้ามส่วนนี้)
create or replace function indiz.ai_due(t timestamptz) returns setof text language sql stable set search_path = '' as $$
  select a.email from (select x.*, (row_number() over (order by length(x.email), x.email) - 1) % 10 as no from indiz.ai x) a join indiz.members m on m.email = a.email
    where a.no = extract(minute from t)::int % 10 and m.banned is null and (m.save is null or indiz.ai_on(a.email, a.plays, t)) $$;
revoke all on function indiz.ai_due(timestamptz) from public;
do $do$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then return; end if;
  create extension if not exists pg_cron; create extension if not exists pg_net;
  if not exists (select 1 from indiz.ai) then perform cron.unschedule(j.jobname) from cron.job j where j.jobname = 'indiz-ai'; return; end if;
  perform cron.schedule('indiz-ai', '* * * * *', $c$
    select net.http_post(url := 'https://anbsrjorkfqbsrbtvlzk.supabase.co/functions/v1/ai-play', headers := jsonb_build_object('Content-Type', 'application/json', 'x-ai-key', (select k.key from indiz.ai_key k)), body := jsonb_build_object('who', d), timeout_milliseconds := 20000)
    from indiz.ai_due(now()) d $c$);
end $do$;
