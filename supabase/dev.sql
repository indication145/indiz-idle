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
