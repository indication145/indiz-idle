-- เซิร์ฟเวอร์ทดสอบ (schema indiz) เข้าบัญชีได้เฉพาะทีมงาน (ผู้ใช้กำหนด 2027-01-01)  รันหลัง setup.sql admin.sql pay.sql รันซ้ำได้  ไม่แตะเซิร์ฟเวอร์ CBT (indiz2) และไม่ลบเซฟใคร
-- เพิ่มทีมงาน:  insert into indiz.devs (email) values (lower('อีเมล')) on conflict do nothing;
-- ถอนทีมงาน:   delete from indiz.devs where email = lower('อีเมล'); update indiz.members set token = null where email = lower('อีเมล');
do $$ begin
  if to_regclass('indiz.devs') is null then -- ครั้งแรก: แอดมินและผู้ทดสอบร้านค้าเป็นทีมงานเลย
    create table indiz.devs (email text primary key, at timestamptz not null default now());
    insert into indiz.devs (email) select lower(email) from indiz.admins union select lower(email) from indiz.pay_testers;
  end if;
end $$;
alter table indiz.devs enable row level security;
revoke all on indiz.devs from public, anon, authenticated;
create or replace function indiz.is_dev(e text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from indiz.devs d where indiz.mailbox(d.email) = indiz.mailbox(lower(e))) $$;
-- ดักที่ตารางสมาชิก: ออก token ให้คนนอกไม่ได้ ไม่ว่ามาจากฟังก์ชันไหน (ล้มทั้งคำสั่ง จึงไม่เหลือบัญชีเปล่าค้าง) รัน setup.sql ซ้ำแล้วยังกันอยู่
create or replace function indiz.dev_gate() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.token is not null and not indiz.is_dev(new.email) then perform indiz.bad(403, 'เซิร์ฟเวอร์นี้สำหรับทีมงานทดสอบเท่านั้น'); end if; return new; end $$;
revoke all on function indiz.is_dev(text), indiz.dev_gate() from public, anon, authenticated;
drop trigger if exists dev_gate on indiz.members;
create trigger dev_gate before insert or update of token on indiz.members for each row execute function indiz.dev_gate();
update indiz.members set token = null where token is not null and not indiz.is_dev(email); -- คนนอกที่เข้าค้างอยู่หลุด เซฟยังอยู่

-- หน้า "ทีมงาน" ในหน้าแอดมิน (ผู้ใช้ให้ทำ 2027-01-02): ดู เพิ่ม ถอน  แอดมินถอนไม่ได้ กันล็อกตัวเองออก
create or replace function indiz.is_boss(e text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from indiz.admins a where indiz.mailbox(lower(a.email)) = indiz.mailbox(lower(e))) $$;
create or replace function public.indiz_admin_devs() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('email', d.email, 'at', d.at, 'boss', indiz.is_boss(d.email), 'name', left(coalesce(m.save->>'name', ''), 16), 'seen', m.seen) order by d.at, d.email), '[]'::jsonb)
    from indiz.devs d left join lateral (select x.save, x.seen from indiz.members x where indiz.mailbox(x.email) = indiz.mailbox(d.email) order by x.seen desc nulls last limit 1) m on true));
end $$;
-- on_ = true เพิ่ม, false ถอน (หลุดจากเซิร์ฟเวอร์ทดสอบทันที เซฟยังอยู่)
create or replace function public.indiz_admin_dev(email text, on_ boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); e text := lower(btrim(coalesce($1, '')));
begin
  if length(e) > 200 or e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then perform indiz.bad(400, 'อีเมลไม่ถูกต้อง'); end if;
  if $2 is null then perform indiz.bad(400, 'คำสั่งไม่ถูกต้อง'); end if;
  lock table indiz.devs in share row exclusive mode;
  if $2 then
    if indiz.is_dev(e) then perform indiz.bad(409, 'อีเมลนี้อยู่ในรายชื่อแล้ว'); end if;
    if (select count(*) from indiz.devs) >= 100 then perform indiz.bad(400, 'ทีมงานเต็ม 100 คนแล้ว'); end if;
    insert into indiz.devs (email) values (e);
  else
    if not indiz.is_dev(e) then perform indiz.bad(404, 'ไม่มีอีเมลนี้ในรายชื่อ'); end if;
    if indiz.is_boss(e) then perform indiz.bad(403, 'ถอนแอดมินไม่ได้'); end if;
    delete from indiz.devs d where indiz.mailbox(d.email) = indiz.mailbox(e);
    update indiz.members m set token = null where m.token is not null and indiz.mailbox(m.email) = indiz.mailbox(e);
  end if;
  insert into indiz.audit (who, act, data) values (a, case when $2 then 'dev_add' else 'dev_del' end, jsonb_build_object('who', e)); return '{"ok": true}'::jsonb;
end $$;
revoke all on function indiz.is_boss(text) from public, anon, authenticated;
revoke all on function public.indiz_admin_devs(), public.indiz_admin_dev(text, boolean) from public, anon;
grant execute on function public.indiz_admin_devs(), public.indiz_admin_dev(text, boolean) to authenticated;
