-- ร้านค้าแบบสแกน QR ของผู้ขายแล้วแนบสลิป แอดมินตรวจและอนุมัติเอง (ผู้ใช้กำหนด 2026-12-27)
-- รันหลัง setup.sql admin.sql server2.sql pay.sql (รันซ้ำได้ ข้อมูลเดิมไม่หาย)  ไฟล์เดียวใช้ทุกเซิร์ฟเวอร์ (srv = เลขเซิร์ฟเวอร์) ไม่ต้องอยู่ใน make_server2.js
-- รายการซื้ออยู่ใน indiz.pay_orders ตารางเดิม (session = 'slip')  pending = รอตรวจ, paid = อนุมัติแล้วรอเกมรับ, done = เกมรับแล้ว, dead = ไม่อนุมัติ
-- เปิดร้าน: หน้าแอดมิน > สลิป > ใส่เลขพร้อมเพย์ (เกมสร้าง QR ใส่ยอดให้เอง) หรือรูป QR แล้วกดเปิดร้าน (แยกตามเซิร์ฟเวอร์ ตั้งต้นปิดไว้)

-- ราคาต้องตรงกับ DATA.shop ใน game/core.js (tests/slip.test.js เทียบให้)  แก้ราคาแล้วต้องรันไฟล์นี้ใหม่
create table if not exists indiz.pay_items (id text primary key, name text not null, satang int not null check (satang > 0), once boolean not null default false);
insert into indiz.pay_items (id, name, satang, once) values
  ('starter', 'แพ็กเริ่มต้น', 3500, true), -- เลิกขายแล้ว (off ใน DATA.shop) เก็บไว้ให้รายการเก่า
  ('helios1', 'แพ็กเริ่มต้น เฮลิออส', 3500, true),
  ('helios2', 'แพ็กเฮลิออส ดาวแดง', 19900, true),
  ('premium', 'พรีเมียมรายเดือน', 14900, false),
  ('plus', 'พรีเมียม+ รายเดือน', 39900, false),
  ('gem1', 'เพชรกำมือ', 6900, false),
  ('gem2', 'เพชรถุงใหญ่', 17900, false),
  ('gem3', 'เพชรหีบสมบัติ', 34900, false)
  on conflict (id) do update set name = excluded.name, satang = excluded.satang, once = excluded.once;
alter table indiz.pay_items add column if not exists off boolean not null default false; -- true = เลิกขายแล้ว เปิด QR และส่งสลิปใหม่ไม่ได้ (ตรงกับ off ใน DATA.shop)
update indiz.pay_items set off = id in ('starter');

-- ตั้งค่าร้านรายเซิร์ฟเวอร์  test = ซื้อได้เฉพาะ indiz.pay_testers และไม่นับเป็นเงินจริง (live = false)
create table if not exists indiz.pay_box (srv int primary key, qr bytea, name text not null default '', open boolean not null default false, test boolean not null default false);
alter table indiz.pay_box add column if not exists pp text not null default ''; -- เลขพร้อมเพย์ผู้ขาย มีเลข = ใช้แทนรูป QR
insert into indiz.pay_box (srv, test) values (1, true), (2, false) on conflict do nothing;

-- รูปสลิป: เห็นเฉพาะแอดมิน ลบรูปหลังตรวจ 90 วัน (บอกผู้เล่นไว้ใน game/privacy.html)  sha = กันใช้สลิปรูปเดิมซ้ำ
create table if not exists indiz.pay_slips (id uuid primary key references indiz.pay_orders on delete cascade, img bytea, sha text not null, why text, by text, done timestamptz);
alter table indiz.pay_slips add column if not exists ref text; -- เลขรายการจาก QR ในสลิป 'ธนาคาร:เลข' หน้าแอดมินอ่านให้ (game/admin/slip.js)  null = ยังไม่อ่าน, '' = อ่านไม่ได้
create index if not exists pay_slips_sha on indiz.pay_slips (sha);
create index if not exists pay_slips_ref on indiz.pay_slips (ref) where ref <> '';
-- ใครเปิดหน้าสแกนจ่ายไว้เมื่อไร: ปิดร้านตอนกำลังโอน คนนั้นยังเปิดซ้ำและส่งสลิปของแพ็กนั้นได้อีก 1 ชั่วโมง (slip_late)  เก็บ 1 วัน
create table if not exists indiz.pay_opens (email text not null, srv int not null, item text not null, at timestamptz not null default now(), primary key (email, srv, item));
alter table indiz.pay_opens enable row level security;
alter table indiz.pay_items enable row level security;
alter table indiz.pay_box enable row level security;
alter table indiz.pay_slips enable row level security;
create or replace function indiz.slip_clean() returns void language sql set search_path = '' as $$
  update indiz.pay_slips set img = null where img is not null and done < now() - interval '90 days';
  delete from indiz.pay_opens where at < now() - interval '1 day' $$;

-- base64 > รูป JPEG  ผิดชนิดหรือใหญ่เกิน = 400
create or replace function indiz.jpeg(t text) returns bytea language plpgsql set search_path = '' as $$
declare b bytea;
begin
  if coalesce(length(t), 0) not between 200 and 900000 then perform indiz.bad(400, 'รูปใหญ่หรือเล็กเกินไป'); end if;
  begin b := decode(t, 'base64'); exception when others then perform indiz.bad(400, 'อ่านรูปไม่ได้'); end;
  if substring(b from 1 for 3) <> '\xffd8ff'::bytea then perform indiz.bad(400, 'อ่านรูปไม่ได้'); end if; return b;
end $$;
create or replace function indiz.b64(b bytea) returns text language sql immutable set search_path = '' as $$ select translate(encode(b, 'base64'), E'\n', '') $$;

-- ---------- เกมเรียก (ตรวจ token ของเกมเอง)
-- เปิด QR ไว้ไม่เกิน 1 ชั่วโมงไหม  item null = แพ็กไหนก็ได้
create or replace function indiz.slip_late(srv int, who text, item text) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from indiz.pay_opens p where p.email = $2 and p.srv = $1 and ($3 is null or p.item = $3) and p.at > now() - interval '1 hour') $$;
-- มีสลิปรอตรวจจนรับเพิ่มไม่ได้ไหม  ต้องบอกตั้งแต่ก่อนเปิด QR ไม่งั้นผู้เล่นโอนเงินแล้วส่งสลิปไม่ได้
create or replace function indiz.slip_room(srv int, who text, item text) returns void language plpgsql set search_path = '' as $$
begin
  if (select i.once from indiz.pay_items i where i.id = $3) and exists (select 1 from indiz.pay_orders o where o.email = who and o.srv = $1 and o.item = $3 and o.session = 'slip' and o.state = 'pending') then perform indiz.bad(409, 'ส่งสลิปของแพ็กนี้แล้ว กำลังรอตรวจ'); end if;
  if (select count(*) from indiz.pay_orders o where o.email = who and o.srv = $1 and o.session = 'slip' and o.state = 'pending') >= 3 then perform indiz.bad(409, 'มีสลิปรอตรวจ 3 รายการแล้ว รอผลก่อนส่งเพิ่ม'); end if;
end $$;
-- ผู้ซื้อคนนี้ซื้อแพ็กนี้ได้ไหม  คืนอีเมล ไม่ได้ = แจ้งเหตุผล
create or replace function indiz.slip_who(srv int, token text, item text) returns text language plpgsql set search_path = '' as $$
declare who text := indiz.pay_who($1, $2); x indiz.pay_box; p indiz.pay_items;
begin
  select * into x from indiz.pay_box b where b.srv = $1; select * into p from indiz.pay_items i where i.id = $3;
  if p.id is null then perform indiz.bad(400, 'ไม่มีสินค้านี้'); end if; if p.off then perform indiz.bad(409, 'แพ็กนี้เลิกขายแล้ว'); end if;
  if not coalesce((x.open or indiz.slip_late($1, who, $3)) and (x.qr is not null or x.pp <> ''), false) or (x.test and not exists (select 1 from indiz.pay_testers t where t.email = who)) then perform indiz.bad(503, 'ร้านค้ายังไม่เปิดขาย'); end if;
  if p.once and exists (select 1 from indiz.pay_orders o where o.email = who and o.srv = $1 and o.item = $3 and o.live = not x.test and not o.gone and o.state in ('paid', 'done')) then perform indiz.bad(409, 'ซื้อแพ็กนี้ไปแล้ว'); end if;
  return who;
end $$;

-- use = ร้านนี้ใช้ระบบสลิป, on = คนนี้ซื้อได้, waiting = รายการที่ยังรอตรวจหรือรอรับของ
create or replace function public.indiz_slip_config(srv int, token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare x indiz.pay_box; who text; n int := 0; k int := 0;
begin
  select * into x from indiz.pay_box b where b.srv = $1;
  if coalesce($2, '') <> '' then
    begin who := indiz.pay_who($1, $2); exception when others then who := null; end;
    select count(*) into n from indiz.pay_orders o where o.email = who and o.srv = $1 and (o.session = 'slip' and o.state = 'pending' or o.state = 'paid'); -- paid นับทุกช่องทาง: แพ็กที่คืนหลังล้างเซฟอาจเคยจ่ายผ่าน Stripe
    select count(*) into k from indiz.pay_orders o where o.email = who and o.srv = $1 and o.state = 'pending' and o.session <> 'slip'; -- old = จ่ายช่องทางเดิมค้างไว้ก่อนเปิดร้านสลิป เกมต้องถามฟังก์ชัน pay ด้วย
  end if;
  x.open := x.open or indiz.slip_late($1, who, null);
  return jsonb_build_object('use', coalesce(x.open and (x.qr is not null or x.pp <> ''), false), 'test', coalesce(x.test, false), 'waiting', n, 'old', k,
    'on', coalesce(x.open and (x.qr is not null or x.pp <> '') and (not x.test or exists (select 1 from indiz.pay_testers t where t.email = who)), false));
end $$;

-- เปิดหน้าสแกนจ่าย
create or replace function public.indiz_slip_open(srv int, token text, item text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.slip_who($1, $2, $3);
begin
  perform indiz.limit_hits('slipqr:' || who, 60); perform indiz.slip_room($1, who, $3);
  delete from indiz.pay_opens p where p.at < now() - interval '1 day';
  insert into indiz.pay_opens (email, srv, item) select who, $1, $3 from indiz.pay_box b where b.srv = $1 and b.open on conflict on constraint pay_opens_pkey do update set at = now(); -- ร้านปิดแล้วเปิดซ้ำได้แต่ไม่ต่อเวลา
  return (select jsonb_build_object('pp', b.pp, 'qr', case when b.pp = '' then indiz.b64(b.qr) end, 'name', b.name, 'test', b.test, 'baht', i.satang / 100) from indiz.pay_box b, indiz.pay_items i where b.srv = $1 and i.id = $3);
end $$;

-- ส่งสลิป  รูปเดิมของคนเดิมที่ยังรอตรวจ = รายการเดิม (กดซ้ำหรือเน็ตหลุดไม่เกิดรายการซ้ำ)
create or replace function public.indiz_slip_send(srv int, token text, item text, baht int, img text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.slip_who($1, $2, $3); p indiz.pay_items; b bytea; h text; n uuid;
begin
  perform indiz.limit_hits('slip:' || who, 10); perform indiz.slip_clean();
  select * into p from indiz.pay_items i where i.id = $3; if p.satang is distinct from $4 * 100 then perform indiz.bad(409, 'ราคาเพิ่งเปลี่ยน โหลดหน้าเกมใหม่แล้วลองอีกครั้ง'); end if;
  begin b := indiz.jpeg($5); exception when sqlstate 'PT400' then return jsonb_build_object('error', sqlerrm); end; -- คืนข้อความแทนการยกเลิกรายการ ให้รูปเสียนับเข้าเพดาน 10 ครั้งด้วย
  h := encode(sha256(b), 'hex');
  select o.id into n from indiz.pay_orders o join indiz.pay_slips s on s.id = o.id where o.email = who and o.srv = $1 and o.item = $3 and o.state = 'pending' and s.sha = h limit 1;
  if n is not null then return jsonb_build_object('id', n); end if;
  perform indiz.slip_room($1, who, $3);
  insert into indiz.pay_orders (srv, email, item, satang, live, session) select $1, who, $3, p.satang, not x.test, 'slip' from indiz.pay_box x where x.srv = $1 returning id into n;
  insert into indiz.pay_slips (id, img, sha) values (n, b, h); return jsonb_build_object('id', n);
end $$;

-- orders = จ่ายแล้วรอเกมรับ, slips = สถานะ 5 รายการล่าสุดให้ผู้เล่นดู
create or replace function public.indiz_slip_list(srv int, token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2);
begin
  perform indiz.limit_hits('sliplist:' || who, 300);
  return jsonb_build_object(
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'item', o.item) order by o.created), '[]'::jsonb) from indiz.pay_orders o where o.email = who and o.srv = $1 and o.state = 'paid'),
    'pending', (select count(*) from indiz.pay_orders o where o.email = who and o.srv = $1 and o.session = 'slip' and o.state = 'pending'),
    'slips', (select coalesce(jsonb_agg(to_jsonb(t) order by t.at desc), '[]'::jsonb) from (select o.id, o.item, o.satang / 100 as baht, o.state, o.created as at, s.why from indiz.pay_orders o join indiz.pay_slips s on s.id = o.id where o.email = who and o.srv = $1 order by o.created desc limit 5) t));
end $$;
create or replace function public.indiz_slip_ack(srv int, token text, ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare who text := indiz.pay_who($1, $2);
begin update indiz.pay_orders o set state = 'done' where o.id = any($3) and o.email = who and o.srv = $1 and o.state = 'paid'; end $$;

-- ---------- หน้าแอดมินเรียก (ชื่อ indiz_admin_* ทุกเซิร์ฟเวอร์ ส่ง srv มาด้วย)
create or replace function indiz.slip_audit(srv int, who text, act text, email text, data jsonb) returns void language plpgsql set search_path = '' as $$
begin execute format('insert into %I.audit (who, act, email, data) values ($1, $2, $3, $4)', case when $1 = 1 then 'indiz' else 'indiz' || $1 end) using $2, $3, $4, $5; end $$;

-- รายการอื่นที่ใช้เลขรายการโอนเดียวกัน  won = เฉพาะที่อนุมัติแล้ว (แยกรายการทดสอบกับเงินจริง)
create or replace function indiz.slip_twin(id uuid, won boolean) returns int language sql stable set search_path = '' as $$
  select count(*)::int from indiz.pay_slips s join indiz.pay_orders o on o.id = s.id join indiz.pay_slips y on y.ref = s.ref and y.id <> s.id join indiz.pay_orders p on p.id = y.id and p.live = o.live
  where s.id = $1 and s.ref <> '' and (not $2 or p.state in ('paid', 'done')) $$;

-- state: pending = รอตรวจ, อื่นๆ = ตรวจแล้ว  same = รายการอื่นที่ใช้รูปเดียวกัน, near / dup = ใช้เลขรายการเดียวกัน / และอนุมัติไปแล้ว
create or replace function public.indiz_admin_slips(srv int, state text, page int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); r jsonb;
begin
  perform indiz.slip_clean();
  select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) into r from (
    select o.id, o.email, o.item, i.name, o.satang / 100.0 as baht, o.live, o.state, o.created as at, s.why, s.by, s.done, s.img is not null as img, (select count(*) from indiz.pay_slips y where y.sha = s.sha and y.id <> s.id) as same, s.ref, indiz.slip_twin(s.id, false) as near, indiz.slip_twin(s.id, true) as dup
    from indiz.pay_orders o join indiz.pay_slips s on s.id = o.id left join indiz.pay_items i on i.id = o.item
    where o.srv = $1 and (o.state = 'pending') = ($2 = 'pending') order by case when $2 = 'pending' then o.created end, coalesce(s.done, o.created) desc limit 50 offset greatest(coalesce($3, 0), 0) * 50) t;
  return jsonb_build_object('list', r, 'pending', (select count(*) from indiz.pay_orders o where o.srv = $1 and o.session = 'slip' and o.state = 'pending'),
    'sum', (select coalesce(sum(o.satang), 0) / 100.0 from indiz.pay_orders o where o.srv = $1 and o.session = 'slip' and o.live and o.state in ('paid', 'done')),
    'box', (select jsonb_build_object('open', b.open, 'test', b.test, 'name', b.name, 'qr', b.qr is not null or b.pp <> '') from indiz.pay_box b where b.srv = $1));
end $$;
create or replace function public.indiz_admin_slip_img(id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin return jsonb_build_object('img', (select indiz.b64(s.img) from indiz.pay_slips s where s.id = $1)); end $$;

-- จดเลขรายการที่หน้าแอดมินอ่านได้  จดแล้วเปลี่ยนไม่ได้ ยกเว้นครั้งก่อนอ่านไม่ได้
create or replace function public.indiz_admin_slip_ref(id uuid, ref text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  if $2 is null or $2 !~ '^(\d{3}:[A-Za-z0-9]{8,40})?$' then perform indiz.bad(400, 'เลขรายการไม่ถูกต้อง'); end if;
  update indiz.pay_slips s set ref = $2 where s.id = $1 and coalesce(s.ref, '') = '';
  return (select jsonb_build_object('ref', s.ref, 'near', indiz.slip_twin(s.id, false), 'dup', indiz.slip_twin(s.id, true)) from indiz.pay_slips s where s.id = $1);
end $$;

-- อนุมัติหรือไม่อนุมัติ  อนุมัติรายการที่เคยปฏิเสธได้ (กดผิด) แต่รายการที่อนุมัติแล้วถอนไม่ได้ เพราะของเข้าเกมแล้ว (ลดของคืนในหน้าผู้เล่น)
create or replace function public.indiz_admin_slip_do(id uuid, ok boolean, why text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); o indiz.pay_orders; w text := nullif(left(btrim(coalesce($3, '')), 200), '');
begin
  select * into o from indiz.pay_orders x where x.id = $1 and x.session = 'slip' for update; if o.id is null then perform indiz.bad(404, 'ไม่พบรายการนี้'); end if;
  if $2 is null or o.state in ('paid', 'done') or (not $2 and o.state = 'dead') then perform indiz.bad(409, 'รายการนี้ตรวจไปแล้ว'); end if;
  if not $2 and w is null then perform indiz.bad(400, 'ใส่เหตุผลให้ผู้เล่นรู้ก่อน'); end if;
  if $2 and (select s.ref from indiz.pay_slips s where s.id = o.id) is null then perform indiz.bad(409, 'ยังไม่ได้อ่านเลขรายการในสลิป ปิดแล้วเปิดสลิปนี้ใหม่'); end if; -- '' = อ่านแล้วไม่เจอ อนุมัติได้ (หน้าแอดมินเตือนเอง)
  if $2 then
    perform pg_advisory_xact_lock(hashtext('slip:' || o.srv || o.email)); -- สองรายการของแพ็กซื้อครั้งเดียว อนุมัติพร้อมกันไม่ได้
    perform pg_advisory_xact_lock(hashtext('slipref:' || s.ref)) from indiz.pay_slips s where s.id = o.id and s.ref <> ''; -- เงินก้อนเดียวอนุมัติได้รายการเดียว
    if indiz.slip_twin(o.id, true) > 0 then perform indiz.bad(409, 'เลขรายการโอนนี้อนุมัติไปแล้วในรายการอื่น'); end if;
    if exists (select 1 from indiz.pay_items i where i.id = o.item and i.once) and exists (select 1 from indiz.pay_orders x where x.email = o.email and x.srv = o.srv and x.item = o.item and x.live = o.live and not x.gone and x.state in ('paid', 'done')) then perform indiz.bad(409, 'ผู้เล่นได้แพ็กซื้อครั้งเดียวนี้ไปแล้ว ถ้าโอนซ้ำให้คืนเงิน'); end if;
  end if;
  update indiz.pay_orders x set state = case when $2 then 'paid' else 'dead' end, paid = case when $2 then now() end where x.id = o.id;
  update indiz.pay_slips s set why = case when $2 then null else w end, by = a, done = now() where s.id = o.id;
  perform indiz.slip_audit(o.srv, a, case when $2 then 'slip_ok' else 'slip_no' end, o.email, jsonb_build_object('item', o.item, 'baht', o.satang / 100.0, 'why', w)); return '{}'::jsonb;
end $$;

-- ตั้งค่าร้าน  ค่า null = ไม่เปลี่ยน (pp ว่าง = เลิกใช้เลข กลับไปใช้รูป)  คืนค่าปัจจุบันพร้อมรูป QR
drop function if exists public.indiz_admin_slip_box(int, boolean, text, text);
create or replace function public.indiz_admin_slip_box(srv int, open boolean, name text, qr text, pp text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); x indiz.pay_box; d text := regexp_replace($5, '[\s-]', '', 'g');
begin
  if d !~ '^(0\d{9}|\d{13}|\d{15})?$' then perform indiz.bad(400, 'เลขพร้อมเพย์ต้องเป็นเบอร์มือถือ 10 หลัก เลขประจำตัว 13 หลัก หรือ e-Wallet 15 หลัก'); end if;
  update indiz.pay_box b set qr = case when $4 is null then b.qr else indiz.jpeg($4) end, pp = coalesce(d, b.pp), name = coalesce(left(btrim($3), 80), b.name), open = coalesce($2, b.open) where b.srv = $1 returning * into x;
  if x.srv is null then perform indiz.bad(400, 'ไม่มีเซิร์ฟเวอร์นี้'); end if;
  if x.open and ((x.qr is null and x.pp = '') or x.name = '') then perform indiz.bad(400, 'ใส่เลขพร้อมเพย์หรือรูป QR และชื่อบัญชีก่อนเปิดร้าน'); end if;
  if $2 is not null or $3 is not null or $4 is not null or d is not null then perform indiz.slip_audit($1, a, 'slip_box', null, jsonb_build_object('open', x.open, 'name', x.name, 'qr', $4 is not null, 'pp', case when x.pp <> '' then 'ลงท้าย ' || right(x.pp, 4) end)); end if;
  return jsonb_build_object('open', x.open, 'test', x.test, 'name', x.name, 'pp', x.pp, 'qr', indiz.b64(x.qr));
end $$;

-- ---------- สิทธิ์
revoke all on function indiz.slip_clean(), indiz.jpeg(text), indiz.b64(bytea), indiz.slip_who(int, text, text), indiz.slip_late(int, text, text), indiz.slip_room(int, text, text), indiz.slip_audit(int, text, text, text, jsonb), indiz.slip_twin(uuid, boolean) from public, anon, authenticated;
revoke all on function public.indiz_slip_config(int, text), public.indiz_slip_open(int, text, text), public.indiz_slip_send(int, text, text, int, text), public.indiz_slip_list(int, text), public.indiz_slip_ack(int, text, uuid[]) from public, anon, authenticated;
grant execute on function public.indiz_slip_config(int, text), public.indiz_slip_open(int, text, text), public.indiz_slip_send(int, text, text, int, text), public.indiz_slip_list(int, text), public.indiz_slip_ack(int, text, uuid[]) to anon;
revoke all on function public.indiz_admin_slips(int, text, int), public.indiz_admin_slip_img(uuid), public.indiz_admin_slip_ref(uuid, text), public.indiz_admin_slip_do(uuid, boolean, text), public.indiz_admin_slip_box(int, boolean, text, text, text) from public, anon, authenticated;
grant execute on function public.indiz_admin_slips(int, text, int), public.indiz_admin_slip_img(uuid), public.indiz_admin_slip_ref(uuid, text), public.indiz_admin_slip_do(uuid, boolean, text), public.indiz_admin_slip_box(int, boolean, text, text, text) to authenticated;
-- ลบรูปเก่าทุกวัน 03:30 เวลาไทย แม้ไม่มีใครเปิดหน้าแอดมิน (ฐานทดลองที่ไม่มี pg_cron ข้ามส่วนนี้)
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('indiz-slip', '30 20 * * *', 'select indiz.slip_clean()'); end if; end $$;
notify pgrst, 'reload schema';
