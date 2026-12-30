-- หน้าเลือกเสียงในหลังบ้าน (แท็บเสียง): กุญแจเปิดชุดเสียงตัวอย่าง และเสียงที่แอดมินเลือก  ใช้ร่วมกันทุกเซิร์ฟเวอร์
-- วิธีใช้: รัน setup.sql และ admin.sql ก่อน แล้วรันไฟล์นี้ (รันซ้ำได้)  จากนั้นใส่กุญแจด้วยคำสั่งที่ node sprites/sounds/make_admin.js key บอก
-- เสียงตัวอย่างอยู่บนเว็บแบบเข้ารหัส (game/admin/snd_*.bin) เพราะข้อตกลงห้ามแจกไฟล์เสียงเดี่ยว  ห้ามใส่กุญแจในโปรเจกต์
create table if not exists indiz.sound_key (one boolean primary key default true check (one), k text not null check (k ~ '^[0-9a-f]{64}$'));
create table if not exists indiz.sound_pick (slot text primary key check (slot ~ '^[a-z0-9_]{1,40}$'), pick text not null default '' check (pick ~ '^[a-z0-9_]{0,40}$'), note text not null default '', by text not null, at timestamptz not null default now());
alter table indiz.sound_key enable row level security; alter table indiz.sound_pick enable row level security;

create or replace function public.indiz_admin_sounds() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  return jsonb_build_object('key', (select k from indiz.sound_key), 'picks', coalesce((select jsonb_object_agg(p.slot, jsonb_build_object('pick', p.pick, 'note', p.note, 'at', p.at)) from indiz.sound_pick p), '{}'::jsonb));
end $$;
-- pick ว่าง = ไม่ชอบทุกแบบ ให้สร้างใหม่ตาม note
create or replace function public.indiz_admin_sound_pick(slot text, pick text, note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin();
begin
  if coalesce($1, '') !~ '^[a-z0-9_]{1,40}$' or coalesce($2, '') !~ '^[a-z0-9_]{0,40}$' then perform indiz.bad(400, 'เสียงที่เลือกไม่ถูกต้อง'); end if;
  insert into indiz.sound_pick (slot, pick, note, by) values ($1, coalesce($2, ''), left(btrim(coalesce($3, '')), 300), a)
    on conflict on constraint sound_pick_pkey do update set pick = excluded.pick, note = excluded.note, by = excluded.by, at = now();
  return '{"ok": true}'::jsonb;
end $$;
revoke all on function public.indiz_admin_sounds(), public.indiz_admin_sound_pick(text, text, text) from public, anon, authenticated;
grant execute on function public.indiz_admin_sounds(), public.indiz_admin_sound_pick(text, text, text) to authenticated;
notify pgrst, 'reload schema';
