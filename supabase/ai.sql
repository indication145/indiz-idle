-- ผู้เล่น AI ที่เล่นเองบนเซิร์ฟเวอร์ (รันหลัง setup.sql arena.sql raid.sql และ admin.sql รันซ้ำได้ เซฟเดิมไม่หาย)  สมองอยู่ใน supabase/functions/ai-play/
-- ชื่อต้องขึ้นต้นด้วย "AI " เสมอ ผู้เล่นจะได้รู้ว่าไม่ใช่คนจริง  อีเมลลงท้าย @ai.indiz จึงไม่มีใครล็อกอินได้
-- หยุดตัวเดียว: ระงับในหน้าแอดมิน   หยุดทั้งหมด: select cron.unschedule('indiz-ai');   ลบทั้งหมด: delete from indiz.members where email like '%@ai.indiz';
-- เพิ่มตัว: เพิ่มแถวใน insert ด้านล่าง  plays = ช่วงที่เล่นต่อวัน [[เริ่มนาทีที่เท่าไรของวันตามเวลาไทย, นานกี่นาที]] เลื่อนวันละไม่เกิน 40 นาทีเอง ห้ามข้ามเที่ยงคืน
create table if not exists indiz.ai (email text primary key references indiz.members on delete cascade, name text not null check (name like 'AI %'), plays jsonb not null, ran timestamptz);
create table if not exists indiz.ai_key (one boolean primary key default true check (one), key text not null);
alter table indiz.ai add column if not exists style text not null default ''; -- สไตล์การเล่น ดู STYLES ใน functions/ai-play/play.mjs (ว่าง = แบบกลางๆ)
alter table indiz.ai enable row level security;
alter table indiz.ai_key enable row level security;
insert into indiz.ai_key (key) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
-- รายชื่อเริ่ม (เซิร์ฟเวอร์ 2 ใช้รายชื่อใน make_server2.js แทนช่วงนี้)
insert into indiz.members (email) values ('ai1@ai.indiz'), ('ai2@ai.indiz'), ('ai3@ai.indiz') on conflict do nothing;
insert into indiz.ai (email, name, plays) values
  ('ai1@ai.indiz', 'AI มะลิ', '[[1200,30]]'),                      -- เล่นน้อย วันละ 30 นาที
  ('ai2@ai.indiz', 'AI คิริน', '[[720,60],[1230,60]]'),             -- เล่นปกติ วันละ 2 ชั่วโมง
  ('ai3@ai.indiz', 'AI ธอร์น', '[[420,120],[780,120],[1200,120]]')  -- เล่นหนัก วันละ 6 ชั่วโมง
  on conflict (email) do update set name = excluded.name, plays = excluded.plays;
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
  return jsonb_build_object('email', a.email, 'name', a.name, 'style', a.style, 'min', 10, 'now', floor(extract(epoch from now()) * 1000), 'save', m.save, 'token', t,
    'mail', (select coalesce(jsonb_agg(to_jsonb(x) - 'email' - 'by' - 'done' order by x.id), '[]'::jsonb) from indiz.mail x where x.email = a.email and x.done is null and (x.until is null or x.until > now())));
end $$;
create or replace function public.indiz_ai_put(key text, who text, save jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s jsonb := $3; n text;
begin
  perform indiz.ai_check($1); select x.name into n from indiz.ai x where x.email = $2; if n is null then perform indiz.bad(404, 'ไม่ใช่ผู้เล่น AI'); end if;
  if jsonb_typeof(s) is distinct from 'object' or s->>'v' is distinct from '1' or jsonb_typeof(s->'heroes') is distinct from 'object' or coalesce(s->>'best', '') !~ '^[1-9][0-9]{0,5}$' or length(s::text) > 300000 then perform indiz.bad(400, 'เซฟไม่ถูกต้อง'); end if;
  s := jsonb_set(s, '{name}', to_jsonb(n)); perform indiz.daily($2);
  update indiz.members m set save = s, best = (s->>'best')::int, seen = now() where m.email = $2;
  if jsonb_typeof(s->'mail') = 'array' then update indiz.mail x set done = now() where x.email = $2 and x.done is null and s->'mail' @> to_jsonb(x.id); end if;
  return '{"ok": true}'::jsonb;
end $$;
revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_ai_take(text, text), public.indiz_ai_put(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.indiz_ai_take(text, text), public.indiz_ai_put(text, text, jsonb),
  public.indiz_arena(text), public.indiz_arena_fight(text, uuid, int), public.indiz_arena_end(text, uuid, boolean), public.indiz_raid(text), public.indiz_raid_fight(text), public.indiz_raid_end(text, uuid, bigint) to service_role;
notify pgrst, 'reload schema';

-- ทุก 10 นาที เรียก Edge Function เฉพาะตัวที่ถึงเวลาเล่น แยกครั้งละตัว (ฐานทดลองที่ไม่มี pg_cron ข้ามส่วนนี้)
do $do$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then return; end if;
  create extension if not exists pg_cron; create extension if not exists pg_net;
  perform cron.schedule('indiz-ai', '*/10 * * * *', $c$
    select net.http_post(url := 'https://anbsrjorkfqbsrbtvlzk.supabase.co/functions/v1/ai-play', headers := jsonb_build_object('Content-Type', 'application/json', 'x-ai-key', (select k.key from indiz.ai_key k)), body := jsonb_build_object('who', a.email), timeout_milliseconds := 20000)
    from indiz.ai a join indiz.members m on m.email = a.email where m.banned is null and (m.save is null or indiz.ai_on(a.email, a.plays, now())) $c$);
end $do$;
