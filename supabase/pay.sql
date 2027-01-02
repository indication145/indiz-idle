-- ร้านค้าพร้อมเพย์ของ Indiz Idle บน Supabase  รันหลัง setup.sql (รันซ้ำได้ ข้อมูลเดิมไม่หาย)
-- คนเรียกคือ Edge Function supabase/functions/pay เท่านั้น (สิทธิ์ service_role) เว็บเรียกตรงไม่ได้  ไม่มีคีย์ Stripe ในฐานข้อมูล
-- ตารางเดียวใช้ทุกเซิร์ฟเวอร์ (srv = เลขเซิร์ฟเวอร์) จึงไม่ต้องอยู่ใน make_server2.js
-- รายการซื้อไม่ผูก foreign key กับ members: ลบบัญชีหรือล้างเซฟแล้วยังตรวจยอดกับ Stripe ได้
create table if not exists indiz.pay_orders (
  id uuid primary key default gen_random_uuid(), srv int not null, email text not null, item text not null, satang int not null check (satang > 0),
  live boolean not null, state text not null default 'pending' check (state in ('pending', 'paid', 'done', 'dead')), session text,
  created timestamptz not null default now(), checked timestamptz not null default '-infinity', paid timestamptz);
alter table indiz.pay_orders add column if not exists gone boolean not null default false; -- true = แพ็กของรอบก่อนล้างเซฟที่ไม่คืน (wipe.sql) ไม่นับว่าซื้อแล้ว จึงซื้อใหม่ได้
create index if not exists pay_orders_who on indiz.pay_orders (email, srv, live, state);
alter table indiz.pay_orders enable row level security;
-- ใครซื้อด้วยคีย์ทดสอบได้ (ไม่ตัดเงินจริงแต่ได้ของจริง จึงห้ามเปิดให้ทุกคน)
--   เพิ่ม: insert into indiz.pay_testers values ('อีเมล') on conflict do nothing;   ถอน: delete from indiz.pay_testers where email = 'อีเมล';
create table if not exists indiz.pay_testers (email text primary key);
alter table indiz.pay_testers enable row level security;

-- อีเมลของเจ้าของ token ในเซิร์ฟเวอร์ที่บอก  token ผิดหรือถูกระงับ = 401 403 จาก auth ของเซิร์ฟเวอร์นั้น
create or replace function indiz.pay_who(srv int, token text) returns text language plpgsql set search_path = '' as $$
declare s text := case when srv = 1 then 'indiz' else 'indiz' || srv end; who text;
begin
  if srv is null or srv not between 1 and 9 or to_regprocedure(s || '.auth(text)') is null then perform indiz.bad(400, 'ไม่มีเซิร์ฟเวอร์นี้'); end if;
  execute format('select (%I.auth($1)).email', s) into who using token; return who;
end $$;

create or replace function public.indiz_pay_me(srv int, token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2);
begin return jsonb_build_object('tester', exists (select 1 from indiz.pay_testers t where t.email = who)); end $$;

-- เปิดรายการใหม่  once = ซื้อได้ครั้งเดียว
create or replace function public.indiz_pay_new(srv int, token text, item text, satang int, live boolean, once boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2); n uuid;
begin
  perform indiz.limit_hits('pay:' || who, 10);
  if not $5 and not exists (select 1 from indiz.pay_testers t where t.email = who) then perform indiz.bad(403, 'ร้านค้ายังไม่เปิดขาย'); end if;
  if $6 and exists (select 1 from indiz.pay_orders o where o.email = who and o.srv = $1 and o.item = $3 and o.live = $5 and not o.gone and o.state in ('paid', 'done')) then perform indiz.bad(409, 'ซื้อแพ็กนี้ไปแล้ว'); end if;
  insert into indiz.pay_orders (srv, email, item, satang, live) values ($1, who, $3, $4, $5) returning id into n; return n;
end $$;
create or replace function public.indiz_pay_session(id uuid, session text) returns void language sql security definer set search_path = '' as $$
  update indiz.pay_orders o set session = $2 where o.id = $1 and o.state = 'pending' and o.session is null $$;

-- รายการที่ต้องถาม Stripe (รายการเดิมไม่ถี่กว่าทุก 2 วินาที เว้นแต่ force)
create or replace function public.indiz_pay_due(srv int, token text, live boolean, force boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2); r jsonb;
begin
  perform indiz.limit_hits('paydue:' || who, 300);
  update indiz.pay_orders o set state = 'dead' where o.email = who and o.state = 'pending' and o.session is null and o.created < now() - interval '1 hour';
  with d as (update indiz.pay_orders o set checked = now() where o.id in (select x.id from indiz.pay_orders x where x.email = who and x.srv = $1 and x.live = $3 and x.state = 'pending' and x.session is not null
      and ($4 or x.checked < now() - interval '2 seconds') order by x.created desc limit 20) returning o.id, o.item, o.session, o.satang)
  select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) into r from d; return r;
end $$;
-- ผลจาก Stripe: เปลี่ยนได้เฉพาะรายการที่ยังรอ
create or replace function public.indiz_pay_mark(id uuid, ok boolean) returns void language sql security definer set search_path = '' as $$
  update indiz.pay_orders o set state = case when $2 then 'paid' else 'dead' end, paid = case when $2 then now() end where o.id = $1 and o.state = 'pending' $$;
create or replace function public.indiz_pay_list(srv int, token text, live boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2);
begin return jsonb_build_object(
  'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'item', o.item) order by o.created), '[]'::jsonb) from indiz.pay_orders o where o.email = who and o.srv = $1 and o.live = $3 and o.state = 'paid'),
  'pending', (select count(*) from indiz.pay_orders o where o.email = who and o.srv = $1 and o.live = $3 and o.state = 'pending' and o.session is not null)); end $$;
-- เกมรับของและส่งเซฟขึ้นบัญชีแล้ว
create or replace function public.indiz_pay_ack(srv int, token text, ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2);
begin update indiz.pay_orders o set state = 'done' where o.id = any($3) and o.email = who and o.srv = $1 and o.state = 'paid'; end $$;

-- กู้เซฟเก่า (restore ใน setup.sql): รายการที่รับไปแล้วแต่เซฟที่กู้ยังไม่มีใบเสร็จ กลับเป็นรอรับ เกมส่งของให้ใหม่  รายการที่มีใบเสร็จอยู่แล้วไม่แตะ จึงไม่ซ้ำ
-- แต่ละเซิร์ฟเวอร์มีของตัวเอง แตะได้เฉพาะรายการของเซิร์ฟเวอร์นั้น  เปิดเซิร์ฟเวอร์ใหม่ต้องรันไฟล์นี้ซ้ำ
do $do$ declare n int; s text; begin
  for n in 1..9 loop s := case when n = 1 then 'indiz' else 'indiz' || n end; continue when to_regnamespace(s) is null;
    execute format($q$create or replace function %I.pay_again(who text, s jsonb) returns void language sql set search_path = '' as $f$
  update indiz.pay_orders o set state = 'paid' where o.srv = %s and o.email = $1 and o.state = 'done' and not o.gone and not coalesce($2->'shop'->'receipts' @> to_jsonb(o.id::text), false) $f$$q$, s, n);
    execute format('revoke all on function %I.pay_again(text, jsonb) from public, anon, authenticated', s);
  end loop; end $do$;

revoke all on function indiz.pay_who(int, text) from public, anon, authenticated;
revoke all on function public.indiz_pay_me(int, text), public.indiz_pay_new(int, text, text, int, boolean, boolean), public.indiz_pay_session(uuid, text), public.indiz_pay_due(int, text, boolean, boolean),
  public.indiz_pay_mark(uuid, boolean), public.indiz_pay_list(int, text, boolean), public.indiz_pay_ack(int, text, uuid[]) from public, anon, authenticated;
grant execute on function public.indiz_pay_me(int, text), public.indiz_pay_new(int, text, text, int, boolean, boolean), public.indiz_pay_session(uuid, text), public.indiz_pay_due(int, text, boolean, boolean),
  public.indiz_pay_mark(uuid, boolean), public.indiz_pay_list(int, text, boolean), public.indiz_pay_ack(int, text, uuid[]) to service_role;
notify pgrst, 'reload schema';

-- ---------- ชดเชยหลังล้างเซฟจบ CBT ----------
-- ห้ามล้างตาราง indiz.pay_orders  สรุปยอดเงินจริงที่ของเข้าแล้วหรือจ่ายแล้ว แยกตามเซิร์ฟเวอร์และบัญชี (หักรายการที่คืนเงินใน Stripe เอง):
--   select srv, email, sum(satang) / 100.0 as baht, string_agg(item, ', ' order by paid) as items from indiz.pay_orders where live and state in ('paid', 'done') group by srv, email order by baht desc;
-- คืนแพ็กเดิมให้เองใน wipe.sql (wipe_run)  แพ็กซื้อครั้งเดียวที่คืนให้ยังนับว่าซื้อแล้ว จึงซื้อซ้ำไม่ได้  แพ็กเฮลิออสไม่คืน (gone = true) จึงซื้อใหม่ได้
