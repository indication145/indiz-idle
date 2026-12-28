-- ระบบเพื่อนของ Indiz Idle บน Supabase: ขอเป็นเพื่อน รับ ลบ และดูทีมลงด่านของเพื่อน (ใช้ยืมฮีโร่ตัวที่ 5 ในดันเจี้ยนพิเศษ)
-- วิธีใช้: รัน setup.sql และ arena.sql ก่อน แล้ววางไฟล์นี้ใน SQL Editor > Run (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- เจ้าของฮีโร่ไม่เสียอะไร สิทธิ์ยืมต่อวันคิดในเกม (DATA.souls)  ส่งได้เฉพาะชื่อ รูป ดาว เลเวล ด่าน และทีมลงด่าน ห้ามส่งอีเมลหรือรูน
-- code = รหัสเพื่อน ใช้แทนอีเมลทุกที่ รู้รหัสแล้วทำได้แค่ส่งคำขอ
create or replace function indiz.new_code() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 8) $$;
alter table indiz.members add column if not exists code text not null default indiz.new_code();
create unique index if not exists members_code on indiz.members (code);
create table if not exists indiz.friends (
  a text not null references indiz.members on delete cascade, b text not null references indiz.members on delete cascade, -- a ขอ b
  ok boolean not null default false, at timestamptz not null default now(), primary key (a, b), check (a <> b));
create index if not exists friends_b on indiz.friends (b);
alter table indiz.friends enable row level security;

-- ผู้เล่นที่เป็นเพื่อนหรือถูกแนะนำได้ (ไม่นับคนถูกระงับ ถูกซ่อน และผู้เล่น AI)
create or replace function indiz.friendly(m indiz.members) returns boolean language sql immutable set search_path = '' as $$
  select m.save is not null and m.banned is null and not m.hidden and m.email not like '%@ai.indiz' $$;
create or replace function indiz.friend_card(m indiz.members) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', m.code, 'name', left(coalesce(m.save->>'name', ''), 16), 'icon', i.k, 'star', indiz.num(m.save->'heroes'->i.k->'star'), 'kills', indiz.num(m.save->'kills'), 'best', m.best, 'team', indiz.stage_team(m.save))
    from (select left(coalesce(nullif(m.save->>'icon', ''), m.save->'team'->>0, ''), 20) as k) i $$;
create or replace function indiz.friend_count(who text) returns bigint language sql stable set search_path = '' as $$
  select count(*) from indiz.friends f where f.ok and (f.a = who or f.b = who) $$;
create or replace function indiz.friend_list(who text) returns jsonb language sql stable set search_path = '' as $$
  with l as (select case when f.a = who then f.b else f.a end as e, f.ok, f.a = who as mine, f.at from indiz.friends f where f.a = who or f.b = who),
  c as (select l.*, indiz.friend_card(m) as card, m.seen from l join indiz.members m on m.email = l.e where indiz.friendly(m))
  select jsonb_build_object('code', (select m.code from indiz.members m where m.email = who),
    'friends', (select coalesce(jsonb_agg(c.card order by c.seen desc), '[]'::jsonb) from c where c.ok),
    'asks', (select coalesce(jsonb_agg(c.card order by c.at), '[]'::jsonb) from c where not c.ok and not c.mine),
    'sent', (select coalesce(jsonb_agg(c.card order by c.at), '[]'::jsonb) from c where not c.ok and c.mine),
    'more', (select coalesce(jsonb_agg(indiz.friend_card(q) order by q.seen desc), '[]'::jsonb) from (select m.* from indiz.members m where m.email <> who and m.seen > now() - interval '7 days' and indiz.friendly(m)
      and not exists (select 1 from l where l.e = m.email) order by m.seen desc limit 10) q)) $$;

create or replace function public.indiz_friend(token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1);
begin perform indiz.limit_hits('friend:' || u.email, 120); return indiz.friend_list(u.email); end $$;

-- รับคำขอที่ a ส่งมาหา me (ใช้ทั้งตอนกดรับ และตอนขอสวนทางกัน)
create or replace function indiz.friend_join(a text, me text) returns void language plpgsql set search_path = '' as $$
begin
  if indiz.friend_count(me) >= 30 then perform indiz.bad(400, 'เพื่อนเต็ม 30 คนแล้ว'); end if;
  if indiz.friend_count($1) >= 30 then perform indiz.bad(400, 'เพื่อนของผู้เล่นคนนี้เต็มแล้ว'); end if;
  update indiz.friends f set ok = true, at = now() where f.a = $1 and f.b = me and not f.ok;
  if not found then perform indiz.bad(400, 'ไม่พบคำขอนี้แล้ว'); end if;
  delete from indiz.friends f where f.a = me and f.b = $1;
end $$;

create or replace function public.indiz_friend_ask(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); t indiz.members; f indiz.friends;
begin
  perform indiz.limit_hits('friend_ask:' || u.email, 40);
  if u.save is null or u.hidden then perform indiz.bad(400, 'บัญชีนี้ยังเพิ่มเพื่อนไม่ได้'); end if;
  select * into t from indiz.members m where m.code = lower(btrim($2)) and indiz.friendly(m);
  if t.email is null then perform indiz.bad(400, 'ไม่พบรหัสเพื่อนนี้'); end if;
  if t.email = u.email then perform indiz.bad(400, 'นี่คือรหัสของคุณเอง'); end if;
  select * into f from indiz.friends x where (x.a = u.email and x.b = t.email) or (x.a = t.email and x.b = u.email) order by x.ok desc, (x.a = t.email) desc limit 1;
  if f.ok then perform indiz.bad(400, 'เป็นเพื่อนกันอยู่แล้ว'); end if;
  if f.a = t.email then perform indiz.friend_join(t.email, u.email); return indiz.friend_list(u.email); end if; -- อีกฝ่ายขอมาก่อนแล้ว
  if f.a is not null then perform indiz.bad(400, 'ส่งคำขอไปแล้ว รอเพื่อนกดรับ'); end if;
  if indiz.friend_count(u.email) >= 30 then perform indiz.bad(400, 'เพื่อนเต็ม 30 คนแล้ว'); end if;
  if (select count(*) from indiz.friends x where x.a = u.email and not x.ok) >= 20 then perform indiz.bad(400, 'มีคำขอที่รอตอบ 20 คนแล้ว'); end if;
  if (select count(*) from indiz.friends x where x.b = t.email and not x.ok) >= 50 then perform indiz.bad(400, 'ผู้เล่นคนนี้มีคำขอค้างอยู่มาก ลองใหม่ภายหลัง'); end if;
  insert into indiz.friends (a, b) values (u.email, t.email) on conflict do nothing;
  return indiz.friend_list(u.email);
end $$;

-- ok = true รับคำขอ, false = ปฏิเสธ ยกเลิกคำขอ หรือลบเพื่อน
create or replace function public.indiz_friend_set(token text, code text, ok boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); t text;
begin
  perform indiz.limit_hits('friend_set:' || u.email, 120);
  select m.email into t from indiz.members m where m.code = lower(btrim($2));
  if t is null then perform indiz.bad(400, 'ไม่พบผู้เล่นคนนี้'); end if;
  if $3 then perform indiz.friend_join(t, u.email); else delete from indiz.friends f where (f.a = u.email and f.b = t) or (f.a = t and f.b = u.email); end if;
  return indiz.friend_list(u.email);
end $$;

-- ประลองกับเพื่อน: ทีมตั้งรับของเพื่อน (indiz.arena_team ใน arena.sql) ไม่มีคะแนนและรางวัล จึงให้เครื่องผู้เล่นคิดผลเองได้ และไม่บันทึกอะไร
create or replace function public.indiz_friend_duel(token text, code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u indiz.members := indiz.auth($1); t indiz.members;
begin
  perform indiz.limit_hits('friend_duel:' || u.email, 120);
  select m.* into t from indiz.members m join indiz.friends f on f.ok and ((f.a = u.email and f.b = m.email) or (f.a = m.email and f.b = u.email)) where m.code = lower(btrim($2)) and indiz.friendly(m);
  if t.email is null then perform indiz.bad(400, 'ไม่ได้เป็นเพื่อนกันแล้ว'); end if;
  return jsonb_build_object('foe', indiz.arena_team(t.save));
end $$;

revoke all on all functions in schema indiz from public;
revoke all on function public.indiz_friend(text), public.indiz_friend_ask(text, text), public.indiz_friend_set(text, text, boolean), public.indiz_friend_duel(text, text) from public, anon, authenticated;
grant execute on function public.indiz_friend(text), public.indiz_friend_ask(text, text), public.indiz_friend_set(text, text, boolean), public.indiz_friend_duel(text, text) to anon;
notify pgrst, 'reload schema';
