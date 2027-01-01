-- ตรวจเซฟผิดปกติ (ผู้ใช้ให้ทำ 2026-12-30): ส่งข้อมูลดิบให้แท็บ "ตรวจเซฟ" ในหน้าแอดมิน  เกณฑ์อยู่ที่ game/admin/guard.js
-- รันหลัง setup.sql admin.sql server2.sql pay.sql (รันซ้ำได้)  ไฟล์เดียวใช้ทุกเซิร์ฟเวอร์ (srv = เลขเซิร์ฟเวอร์) ไม่ต้องอยู่ใน make_server2.js
-- อ่านอย่างเดียว ไม่แตะเซฟและไม่เพิ่มงานตอนผู้เล่นบันทึก  ย้อนหลังใช้เซฟสำรองรายวันใน backups (7 วันล่าสุดที่เล่น)

-- ที่แอดมินตรวจแล้วว่าปกติ: keys = { ชื่อกฎ: ระดับตอนตรวจ }  หนักกว่าเดิมหรือมีกฎใหม่จะขึ้นอีก
create table if not exists indiz.guard_ok (srv int not null, email text not null, keys jsonb not null, note text not null default '', by text not null, at timestamptz not null default now(), primary key (srv, email));
alter table indiz.guard_ok enable row level security;

create or replace function indiz.guard_schema(srv int) returns text language plpgsql stable set search_path = '' as $$
declare s text := case when srv = 1 then 'indiz' else 'indiz' || srv end;
begin
  if srv is null or srv not between 1 and 9 or to_regclass(s || '.members') is null then perform indiz.bad(400, 'ไม่มีเซิร์ฟเวอร์นี้'); end if; return s;
end $$;

-- รูนทั้งคลังย่อเหลือตัวเลขที่ใช้ตรวจ: top = ค่าออปชันต่อดาวต่อครั้งที่ทอยสูงสุดของแต่ละออปชัน, over = ทอยเกินจำนวนที่เป็นไปได้กี่ครั้ง (มากสุดในคลัง)
-- every = ตีบวกกี่ขั้นได้ทอยเพิ่ม 1 ครั้ง (DATA.runes.subEvery)
create or replace function indiz.guard_runes(l jsonb, every int) returns jsonb language sql immutable set search_path = '' as $$
  with r as (select greatest(1, indiz.num(e->'star')) as star, indiz.num(e->'lv') as lv, case when jsonb_typeof(e->'sub') = 'array' then e->'sub' else '[]'::jsonb end as sub
      from jsonb_array_elements(case when jsonb_typeof(l) = 'array' then l else '[]'::jsonb end) e where jsonb_typeof(e) = 'object'),
    q as (select r.star, r.lv, s->>0 as k, case when jsonb_typeof(s->1) = 'number' then (s->>1)::numeric else 0 end as v, nullif(indiz.num(s->2), 0) as n from r, jsonb_array_elements(r.sub) s where jsonb_typeof(s) = 'array'),
    t as (select q.k, max(q.v / q.star / coalesce(q.n, 1 + q.lv / $2)) as top from q where q.k ~ '^[a-z]{2,10}$' group by q.k)
  select jsonb_build_object('n', (select count(*) from r), 'star', (select coalesce(max(star), 0) from r), 'lv', (select coalesce(max(lv), 0) from r), 'top', (select coalesce(jsonb_object_agg(t.k, t.top), '{}'::jsonb) from t),
    'over', (select coalesce(max((select sum(greatest(1, indiz.num(s->2))) from jsonb_array_elements(r.sub) s where jsonb_typeof(s) = 'array') - 3 - r.lv / $2), 0) from r)) $$;

-- เฉพาะช่องที่ใช้ตรวจ  full = เซฟปัจจุบัน (รวมรูน)
create or replace function indiz.guard_pick(s jsonb, every int, full_ boolean) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('gems', s->'gems', 'ticket', s->'ticket', 'pulls', s->'pulls', 'kills', s->'kills', 'best', s->'best', 'tower', s->'tower', 'gold', s->'gold', 'eco', s->'eco', 'mats', s->'mats', 'relics', s->'relics', 'cards', s->'cards', 'boxes', s->'boxes', 'heroes', s->'heroes', 'next', s->'runes'->'next')
    || case when full_ then jsonb_build_object('runes', indiz.guard_runes(s->'runes'->'list', every)) else '{}'::jsonb end $$;

-- คนที่เล่นใน 30 วันล่าสุด  เซฟที่รูปแบบพังจนอ่านไม่ได้ส่งกลับเป็น broken ไม่ให้ล้มทั้งรายการ
create or replace function public.indiz_admin_guard(srv int, every int default 3) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := indiz.admin(); s text := indiz.guard_schema($1); book boolean := to_regclass(s || '.rolls') is not null; rolls jsonb; m record; o jsonb := '[]'::jsonb; one jsonb; old jsonb; mail jsonb; back jsonb; step int := greatest(1, coalesce($2, 3));
begin
  for m in execute format($q$select m.email, m.save, m.best, m.created, m.seen, m.days, m.hidden, m.banned from %I.members m where m.save is not null and m.seen > now() - interval '30 days' order by m.seen desc limit 500$q$, s) loop
    begin
      execute format($q$select coalesce(jsonb_agg(jsonb_build_object('at', b.at, 's', indiz.guard_pick(b.save, $2, false)) order by b.id), '[]'::jsonb) from %I.backups b where b.email = $1 and b.day is not null$q$, s) into old using m.email, step;
      one := jsonb_build_object('s', indiz.guard_pick(m.save, step, true), 'old', old);
    exception when others then one := '{"broken": true}'::jsonb; end;
    execute format($q$select coalesce(jsonb_agg(jsonb_build_object('at', x.done, 'ops', x.ops) order by x.id), '[]'::jsonb) from %I.mail x where x.email = $1 and x.done is not null and x.ops <> '{}'::jsonb$q$, s) into mail using m.email;
    execute format($q$select coalesce(jsonb_agg(x.at order by x.id), '[]'::jsonb) from %I.audit x where x.email = $1 and x.act = 'restore'$q$, s) into back using m.email;
    -- ผลสุ่มจริงจากสมุด (gacha.sql) ตั้งแต่เริ่มเกมครั้งล่าสุด: n = สุ่มกี่ครั้ง, ids = ได้ตัวไหนกี่ตัว (รวมกล่องและภารกิจตู้)
    rolls := null; if book then execute format($q$with r as (select * from %1$I.rolls x where x.email = $1 and x.n > coalesce((select max(y.n) from %1$I.rolls y where y.email = $1 and y.kind = 'new'), 0))
      select jsonb_build_object('n', (select coalesce(sum(indiz.num(r.arg->'n')), 0) from r where r.kind = 'pull'), 'ids', (select coalesce(jsonb_object_agg(q.id, q.c), '{}'::jsonb) from (select e.id, count(*) as c from r, jsonb_array_elements_text(r.out->'ids') e(id) where r.kind = 'pull' group by e.id) q))$q$, s) into rolls using m.email; end if;
    o := o || (one || jsonb_build_object('rolls', rolls, 'email', m.email, 'name', left(coalesce(m.save->>'name', ''), 16), 'best', m.best, 'created', m.created, 'seen', m.seen, 'days', m.days, 'hidden', m.hidden, 'banned', m.banned, 'ai', m.email like '%@ai.indiz', 'mail', mail, 'back', back,
      'buy', (select coalesce(jsonb_agg(jsonb_build_object('at', coalesce(p.paid, p.created), 'item', p.item)), '[]'::jsonb) from indiz.pay_orders p where p.email = m.email and p.srv = $1 and not p.gone and p.state in ('paid', 'done')),
      'ok', (select jsonb_build_object('keys', g.keys, 'note', g.note, 'by', g.by, 'at', g.at) from indiz.guard_ok g where g.srv = $1 and g.email = m.email)));
  end loop;
  return jsonb_build_object('list', o, 'now', now());
end $$;

-- keys = null ยกเลิกที่เคยตรวจ
create or replace function public.indiz_admin_guard_ok(srv int, email text, keys jsonb, note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a text := indiz.admin(); s text := indiz.guard_schema($1); hit boolean; t text := left(btrim(coalesce($4, '')), 300);
begin
  execute format('select exists (select 1 from %I.members m where m.email = $1)', s) into hit using $2; if not hit then perform indiz.bad(404, 'ไม่พบผู้เล่นนี้'); end if;
  execute format('delete from indiz.guard_ok g where g.srv = $1 and not exists (select 1 from %I.members m where m.email = g.email)', s) using $1; -- บัญชีที่ลบไปแล้วไม่เก็บผลตรวจไว้
  if $3 is null then delete from indiz.guard_ok g where g.srv = $1 and g.email = $2;
  else
    if jsonb_typeof($3) <> 'object' or length($3::text) > 2000 or exists (select 1 from jsonb_each($3) k where k.key !~ '^[a-z]{2,12}$' or jsonb_typeof(k.value) <> 'number') then perform indiz.bad(400, 'รายการไม่ถูกต้อง'); end if;
    insert into indiz.guard_ok (srv, email, keys, note, by) values ($1, $2, $3, t, a) on conflict on constraint guard_ok_pkey do update set keys = excluded.keys, note = excluded.note, by = excluded.by, at = now();
  end if;
  execute format('insert into %I.audit (who, act, email, data) values ($1, $2, $3, $4)', s) using a, 'guard', $2, jsonb_build_object('note', t, 'keys', $3); return '{"ok": true}'::jsonb;
end $$;

revoke all on function indiz.guard_schema(int), indiz.guard_runes(jsonb, int), indiz.guard_pick(jsonb, int, boolean) from public, anon, authenticated;
revoke all on function public.indiz_admin_guard(int, int), public.indiz_admin_guard_ok(int, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.indiz_admin_guard(int, int), public.indiz_admin_guard_ok(int, text, jsonb, text) to authenticated;
notify pgrst, 'reload schema';
