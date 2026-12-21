-- ============================================================================
-- S365 Fitness: ปิดช่องโหว่ฐานข้อมูล (ธันวาคม 2026)
-- ============================================================================
-- วิธีรัน (เจ้าของทำครั้งเดียว ใช้เวลาไม่ถึง 1 นาที):
--   1. เปิด https://supabase.com/dashboard แล้วเลือกโปรเจกต์ของ S365
--   2. เมนูซ้าย SQL Editor แล้วกด New query
--   3. คัดลอกทั้งไฟล์นี้ไปวาง แล้วกด Run
--   4. ขึ้นคำว่า Success แปลว่าเสร็จ ถ้าขึ้น error ไม่มีอะไรถูกเปลี่ยน
--      (ทั้งไฟล์อยู่ใน begin/commit) ส่งข้อความ error ให้ผู้ดูแลระบบ
--   รันซ้ำได้ ไม่เสียหาย
--
-- สิ่งที่ไฟล์นี้ทำ:
--   ก. ย้ายรหัสลับของป้าย QR เช็กอินไปเก็บในตารางลับ (เดิมทุกบัญชีอ่านได้)
--      ป้ายที่พิมพ์ติดอยู่ใช้ต่อได้ รหัสเดิมถูกย้ายไปด้วย
--   ข. เช็กอินด้วยเบอร์โทร: ถ้ามีคนลองเบอร์มั่วเกิน 60 ครั้งใน 10 นาที ระบบพักไว้ก่อน
--   ค. ปิดการค้นด้วยชื่อบางส่วนแบบเดิม เว็บตรวจชื่อเต็มและสาขาก่อนเช็กอินผ่านเซิร์ฟเวอร์
--   ง. กันเช็กอินซ้อนกันเมื่อกดพร้อมกัน
--   จ. เทรนเนอร์ขายได้ตามแพ็กเกจที่เจ้าของตั้งไว้เท่านั้น (ราคา ชั่วโมง ระยะเวลา)
--   ฉ. เทรนเนอร์เพิ่มลูกค้าใหม่ได้ แต่ใส่วันหมดอายุหรือชั่วโมง PT เองไม่ได้
--   ช. เทรนเนอร์บันทึก PT ได้เฉพาะลูกค้าในสาขาตัวเอง
--   ซ. ลูกค้ากดยืนยัน PT ได้แค่ "ยืนยัน" หรือ "โต้แย้ง" แก้ช่องอื่นไม่ได้
--   ฌ. รายได้ (payments) แก้ได้เฉพาะเจ้าของ ลบรายการขายได้เฉพาะเจ้าของ
--   ญ. จองคลาสผ่านระบบจองเท่านั้น (กันจองเกินที่นั่ง)
--   ฎ. รายชื่อไฟล์รูปเว็บไซต์ไม่เปิดให้คนนอกไล่ดู (รูปบนเว็บยังแสดงปกติ)
--   ฏ. วันที่เริ่มต้นของสมาชิกใหม่และ PT ใช้เวลาไทย
--
-- หมายเหตุ: ถ้าวันหลังรัน memberships.sql ซ้ำ ให้รันไฟล์นี้ต่ออีกครั้ง
-- เพราะ memberships.sql มีฟังก์ชันเช็กอินแบบเก่าอยู่
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- ก. รหัสลับป้าย QR เช็กอิน: ย้ายจาก branches (ทุกบัญชีอ่านได้) ไป branch_secrets
-- ----------------------------------------------------------------------------
create table if not exists public.branch_secrets (
  branch_id uuid primary key references public.branches (id) on delete cascade,
  staff_token text
);
alter table public.branch_secrets enable row level security;
alter table public.branch_secrets add column if not exists checkin_token text;
alter table public.branch_secrets add column if not exists checkin_token_reset_at timestamptz;
alter table public.branch_secrets add column if not exists checkin_token_reset_by uuid references public.profiles (id) on delete set null;
create unique index if not exists branch_secrets_checkin_token_idx
  on public.branch_secrets (checkin_token) where checkin_token is not null;

-- คัดลอกรหัสเดิม (ป้ายที่ติดอยู่จึงใช้ต่อได้) แล้วลบออกจาก branches
insert into public.branch_secrets (branch_id, checkin_token)
select id, checkin_token from public.branches where checkin_token is not null
on conflict (branch_id) do update
  set checkin_token = coalesce(public.branch_secrets.checkin_token, excluded.checkin_token);
update public.branches set checkin_token = null where checkin_token is not null;

-- ทีมงาน (เจ้าของ พนักงาน เคาน์เตอร์) อ่านรหัสของสาขาตัวเองเพื่อพิมพ์ป้าย
create or replace function public.get_checkin_token()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  if not public.is_staff() then
    raise exception 'ไม่มีสิทธิ์ดูรหัสป้าย QR' using errcode = '42501';
  end if;
  select jsonb_build_object('token', s.checkin_token, 'reset_at', s.checkin_token_reset_at, 'reset_by', p.full_name)
    into v
    from public.branch_secrets s
    left join public.profiles p on p.id = s.checkin_token_reset_by
   where s.branch_id = public.current_branch();
  return coalesce(v, jsonb_build_object('token', null, 'reset_at', null, 'reset_by', null));
end;
$$;
revoke all on function public.get_checkin_token() from public, anon;
grant execute on function public.get_checkin_token() to authenticated;

-- เจ้าของเท่านั้นที่สร้างรหัสใหม่ได้ (ป้ายเก่าจะใช้ไม่ได้ทันที)
create or replace function public.reset_checkin_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_role() is distinct from 'owner' or public.current_branch() is null then
    raise exception 'เจ้าของเท่านั้นที่สร้างรหัสป้ายใหม่ได้' using errcode = '42501';
  end if;
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 200 or p_token !~ '^[A-Za-z0-9_-]+$' then
    raise exception 'รหัสป้ายไม่ถูกต้อง' using errcode = '22023';
  end if;
  insert into public.branch_secrets (branch_id, checkin_token, checkin_token_reset_at, checkin_token_reset_by)
  values (public.current_branch(), p_token, now(), auth.uid())
  on conflict (branch_id) do update
    set checkin_token = excluded.checkin_token,
        checkin_token_reset_at = excluded.checkin_token_reset_at,
        checkin_token_reset_by = excluded.checkin_token_reset_by;
end;
$$;
revoke all on function public.reset_checkin_token(text) from public, anon;
grant execute on function public.reset_checkin_token(text) to authenticated;

-- ----------------------------------------------------------------------------
-- ง. checkin_member: ล็อกแถวลูกค้าระหว่างเช็กอิน สแกนพร้อมกันสองครั้งจึงนับครั้งเดียว
-- (เหมือนเดิมทุกอย่าง เพิ่ม "for update" บรรทัดเดียว)
-- ----------------------------------------------------------------------------
create or replace function public.checkin_member(p_branch uuid, p_member uuid, p_activity text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member public.members%rowtype;
  v_last timestamptz;
  v_now timestamptz := now();
  v_today date := (now() at time zone 'Asia/Bangkok')::date;
  v_new boolean := false;
  v_reason text;
  v_activity text := case when p_activity in ('weights', 'cardio', 'class') then p_activity end;
  v_membership boolean;
begin
  select * into v_member from public.members where id = p_member and branch_id = p_branch for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  v_membership := v_member.membership_expires_on is not null and v_member.membership_expires_on >= v_today;
  v_reason := case
    when v_member.status = 'frozen' then 'frozen'
    when v_membership or v_member.pt_remaining > 0 then null
    when v_member.membership_expires_on is not null then 'expired'
    else 'no_package'
  end;

  if v_reason is not null then
    if not exists (
      select 1 from public.checkin_attempts
       where member_id = v_member.id and reason = v_reason and created_at > v_now - interval '5 minutes'
    ) then
      insert into public.checkin_attempts (branch_id, member_id, reason) values (p_branch, v_member.id, v_reason);
    end if;
    return jsonb_build_object(
      'ok', false,
      'reason', v_reason,
      'name', split_part(btrim(v_member.name), ' ', 1),
      'expires_on', v_member.membership_expires_on,
      'pt_total', v_member.pt_total,
      'pt_remaining', v_member.pt_remaining,
      'promotions', public.promotions_for_member(v_member.id)
    );
  end if;

  select max(checked_in_at) into v_last from public.checkins where member_id = v_member.id;

  if v_last is null or v_last < v_now - interval '3 hours' then
    insert into public.checkins (member_id, branch_id, checked_in_at, activity) values (v_member.id, p_branch, v_now, v_activity);
    update public.members set last_visit = v_today, visit_count = visit_count + 1 where id = v_member.id;
    v_last := v_now;
    v_new := true;
  elsif v_activity is not null then
    update public.checkins set activity = v_activity where member_id = v_member.id and checked_in_at = v_last;
  end if;

  return jsonb_build_object(
    'ok', true,
    'new', v_new,
    'name', split_part(btrim(v_member.name), ' ', 1),
    'checked_in_at', v_last,
    'activity', (select activity from public.checkins where member_id = v_member.id and checked_in_at = v_last limit 1),
    'expires_on', v_member.membership_expires_on,
    'days_left', v_member.membership_expires_on - v_today,
    'frozen', v_member.status = 'frozen',
    'pt_total', v_member.pt_total,
    'pt_remaining', v_member.pt_remaining,
    'promotions', public.promotions_for_member(v_member.id)
  );
end;
$$;
revoke all on function public.checkin_member(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.checkin_member(uuid, uuid, text) to service_role;

-- ----------------------------------------------------------------------------
-- ข. self_checkin: อ่านรหัสจาก branch_secrets และพักเมื่อมีคนลองเบอร์มั่วถี่ๆ
-- ----------------------------------------------------------------------------
create table if not exists public.checkin_failures (
  id bigint generated always as identity primary key,
  branch_id uuid not null references public.branches (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists checkin_failures_branch_idx on public.checkin_failures (branch_id, created_at);
alter table public.checkin_failures enable row level security;
-- ไม่มี policy: ไม่มีบัญชีไหนอ่านหรือเขียนตรงได้ ใช้ผ่าน self_checkin เท่านั้น

create or replace function public.self_checkin(p_token text, p_phone text, p_activity text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch uuid;
  v_digits text := regexp_replace(left(coalesce(p_phone, ''), 40), '\D', '', 'g');
  v_matches integer;
  v_member uuid;
begin
  if coalesce(p_token, '') = '' or char_length(p_token) > 200 then
    return jsonb_build_object('ok', false, 'reason', 'bad_link');
  end if;
  select branch_id into v_branch from public.branch_secrets where checkin_token = p_token;
  if v_branch is null then
    return jsonb_build_object('ok', false, 'reason', 'bad_link');
  end if;

  -- เบอร์ที่ไม่พบเกิน 60 ครั้งใน 10 นาที: น่าจะมีคนไล่สุ่มเบอร์ พักไว้ก่อน
  if (select count(*) from public.checkin_failures
       where branch_id = v_branch and created_at > now() - interval '10 minutes') >= 60 then
    return jsonb_build_object('ok', false, 'reason', 'slow_down');
  end if;

  if length(v_digits) < 9 or length(v_digits) > 12 then
    return jsonb_build_object('ok', false, 'reason', 'bad_phone');
  end if;

  -- เทียบ 9 หลักท้าย 081-234-5678, 0812345678 และ +66812345678 จึงเป็นเบอร์เดียวกัน
  select count(*), min(id::text)::uuid into v_matches, v_member
    from public.members
   where branch_id = v_branch and status <> 'cancelled'
     and right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) = right(v_digits, 9);

  if v_matches = 0 then
    insert into public.checkin_failures (branch_id) values (v_branch);
    delete from public.checkin_failures where created_at < now() - interval '1 day';
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  elsif v_matches > 1 then
    return jsonb_build_object('ok', false, 'reason', 'ask_staff');
  end if;
  return public.checkin_member(v_branch, v_member, p_activity);
end;
$$;
revoke all on function public.self_checkin(text, text, text) from public;
grant execute on function public.self_checkin(text, text, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- ค. ปิดฟังก์ชันค้นด้วยชื่อบางส่วนแบบเดิม เว็บไม่เรียกฟังก์ชันนี้
-- ----------------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_proc where proname = 'self_checkin_by_name' and pronamespace = 'public'::regnamespace) then
    revoke all on function public.self_checkin_by_name(text, text, text) from public, anon, authenticated;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- จ. เทรนเนอร์ขายตามแพ็กเกจเท่านั้น: ฐานข้อมูลเขียนราคา ชั่วโมง และวันที่ตามแพ็กเกจเอง
-- (เจ้าของ พนักงาน และเคาน์เตอร์ ขายแบบเดิม ไม่ถูกตรวจ)
-- ----------------------------------------------------------------------------
create or replace function public.guard_trainer_purchase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch uuid := public.current_branch();
  v_today date := (now() at time zone 'Asia/Bangkok')::date;
  v_member public.members%rowtype;
  v_pkg public.packages%rowtype;
  v_latest_start date;
begin
  if public.current_role() is distinct from 'trainer' then
    return new;
  end if;

  select * into v_member from public.members where id = new.member_id and branch_id = v_branch;
  if not found then
    raise exception 'ไม่พบลูกค้าคนนี้ในสาขา' using errcode = '42501';
  end if;

  new.branch_id := v_branch;
  new.sold_by := auth.uid();
  new.created_by := auth.uid();
  new.purchased_on := v_today;

  if new.sold_by_2 is not null then
    if new.sold_by_2 = auth.uid() or not exists (
      select 1 from public.profiles where id = new.sold_by_2 and branch_id = v_branch and role in ('owner', 'staff', 'trainer')
    ) then
      raise exception 'ผู้ขายคนที่สองต้องเป็นทีมงานในสาขา' using errcode = '42501';
    end if;
  end if;

  if new.kind = 'product' then
    if new.amount is null or new.amount <= 0 then
      raise exception 'ยอดขายสินค้าต้องมากกว่า 0 บาท' using errcode = '22023';
    end if;
    new.package_id := null;
    new.pt_sessions := 0;
    new.starts_on := null;
    new.ends_on := null;
    new.trainer_id := null;
  elsif new.kind = 'pt' and new.package_id is null and not exists (
    select 1 from public.packages where branch_id = v_branch and kind = 'pt' and active and sessions >= 1
  ) then
    -- สาขายังไม่มีแพ็กเกจ PT: เทรนเนอร์กรอกชั่วโมงและราคาเองได้ แต่ต้องมากกว่า 0
    -- (เมื่อเจ้าของสร้างแพ็กเกจ PT แล้ว จะกลับไปขายได้เฉพาะแพ็กเกจ)
    if new.amount is null or new.amount <= 0 then
      raise exception 'ยอดชำระค่า PT ต้องมากกว่า 0 บาท' using errcode = '22023';
    end if;
    if new.pt_sessions is null or new.pt_sessions < 1 or new.pt_sessions > 2000 then
      raise exception 'จำนวนชั่วโมง PT ไม่ถูกต้อง' using errcode = '22023';
    end if;
    new.trainer_id := auth.uid();
    new.starts_on := null;
    new.ends_on := null;
  elsif new.kind in ('membership', 'pt') then
    select * into v_pkg from public.packages
     where id = new.package_id and branch_id = v_branch and kind = new.kind and active;
    if not found then
      raise exception 'เทรนเนอร์ขายได้เฉพาะแพ็กเกจที่เจ้าของตั้งไว้และยังเปิดขาย' using errcode = '42501';
    end if;
    new.amount := v_pkg.price;

    if new.kind = 'pt' then
      if v_pkg.sessions < 1 then
        raise exception 'แพ็กเกจ PT นี้ยังไม่ได้ใส่จำนวนชั่วโมง' using errcode = '22023';
      end if;
      new.pt_sessions := v_pkg.sessions + v_pkg.bonus_sessions;
      new.package_name := 'PT ' || v_pkg.sessions || ' ชั่วโมง'
        || case when v_pkg.bonus_sessions > 0 then ' แถม ' || v_pkg.bonus_sessions else '' end;
      new.trainer_id := auth.uid();
      new.starts_on := null;
      new.ends_on := null;
    else
      new.pt_sessions := 0;
      new.trainer_id := null;
      new.package_name := v_pkg.name;
      -- เริ่มได้ตั้งแต่วันนี้ หรือต่อจากวันหมดอายุเดิม ไม่ล่วงหน้าไปกว่านั้น
      v_latest_start := greatest(v_today, coalesce(v_member.membership_expires_on + 1, v_today));
      if new.starts_on is null or new.starts_on < v_today - 1 or new.starts_on > v_latest_start then
        raise exception 'วันเริ่มสมาชิกไม่ถูกต้อง รีเฟรชหน้าแล้วลองใหม่' using errcode = '22023';
      end if;
      if new.ends_on is null or new.ends_on < new.starts_on
         or new.ends_on > (new.starts_on + make_interval(months => v_pkg.months + v_pkg.bonus_months, days => v_pkg.bonus_days))::date then
        raise exception 'วันหมดอายุยาวกว่าแพ็กเกจ' using errcode = '22023';
      end if;
    end if;
  else
    raise exception 'ประเภทการขายไม่ถูกต้อง' using errcode = '22023';
  end if;

  if new.sold_by_2 is null then
    new.sold_by_2_amount := null;
  elsif new.sold_by_2_amount is not null and (new.sold_by_2_amount < 0 or new.sold_by_2_amount > new.amount) then
    raise exception 'ส่วนแบ่งผู้ขายคนที่สองต้องไม่เกินยอดขาย' using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_trainer_purchase on public.member_purchases;
create trigger guard_trainer_purchase
  before insert on public.member_purchases
  for each row execute function public.guard_trainer_purchase();

-- ----------------------------------------------------------------------------
-- ฉ. เทรนเนอร์เพิ่มลูกค้าใหม่: วันหมดอายุ ชั่วโมง PT และจำนวนครั้งที่มา เริ่มจากศูนย์เสมอ
-- (สิทธิ์จริงมาจากรายการขายเท่านั้น)
-- ----------------------------------------------------------------------------
create or replace function public.guard_trainer_member_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_role() is distinct from 'trainer' then
    return new;
  end if;
  new.branch_id := public.current_branch();
  new.membership_expires_on := null;
  new.pt_total := 0;
  new.pt_remaining := 0;
  new.visit_count := 0;
  new.last_visit := null;
  new.profile_id := null;
  new.line_user_id := null;
  new.pt_trainer_id := null;
  new.status := 'active';
  new.joined_date := (now() at time zone 'Asia/Bangkok')::date;
  return new;
end;
$$;

drop trigger if exists guard_trainer_member_insert on public.members;
create trigger guard_trainer_member_insert
  before insert on public.members
  for each row execute function public.guard_trainer_member_insert();

-- ----------------------------------------------------------------------------
-- ช. เทรนเนอร์บันทึก PT ได้เฉพาะลูกค้าในสาขาตัวเอง
-- ----------------------------------------------------------------------------
drop policy if exists "pt_trainer_insert" on public.pt_sessions;
create policy "pt_trainer_insert" on public.pt_sessions for insert
  to authenticated with check (
    trainer_id = auth.uid()
    and status = 'pending'
    and public.current_role() = 'trainer'
    and branch_id = public.current_branch()
    and exists (select 1 from public.members m where m.id = pt_sessions.member_id and m.branch_id = public.current_branch())
  );

-- ----------------------------------------------------------------------------
-- ซ. ลูกค้าเปลี่ยนได้แค่สถานะ (ยืนยัน หรือ โต้แย้ง) ช่องอื่นของรายการ PT แก้ไม่ได้
-- ----------------------------------------------------------------------------
create or replace function public.guard_member_pt_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_role() is distinct from 'member' then
    return new;
  end if;
  if (to_jsonb(new) - 'status' - 'resolved_at') is distinct from (to_jsonb(old) - 'status' - 'resolved_at') then
    raise exception 'ลูกค้าเปลี่ยนได้เฉพาะการยืนยันหรือโต้แย้ง' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_member_pt_update on public.pt_sessions;
create trigger guard_member_pt_update
  before update on public.pt_sessions
  for each row execute function public.guard_member_pt_update();

-- ซ2. หักชั่วโมง PT เฉพาะตอนเปลี่ยนจาก "รอยืนยัน" หรือ "โต้แย้ง" เป็น "ยืนยัน"
--     (เดิมถ้าแก้รายการที่ยืนยันแล้วกลับไปรอยืนยัน แล้วยืนยันใหม่ จะหักซ้ำ)
create or replace function public.handle_pt_session_approved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and old.status in ('pending', 'disputed') then
    update public.members
      set pt_remaining = greatest(0, pt_remaining - 1)
      where id = new.member_id;
    new.resolved_at = now();
  elsif new.status = 'disputed' and old.status is distinct from 'disputed' then
    new.resolved_at = now();
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- ฌ. รายได้: ทีมงานดูได้ เจ้าของเท่านั้นแก้ได้ (รายการขายยังสร้างรายได้อัตโนมัติเหมือนเดิม)
--    รายการขาย: ทีมงานบันทึกและแก้ได้ เจ้าของเท่านั้นลบได้
-- ----------------------------------------------------------------------------
drop policy if exists "payments_staff_all" on public.payments;
drop policy if exists "payments_staff_select" on public.payments;
create policy "payments_staff_select" on public.payments for select
  to authenticated using (public.is_staff() and branch_id = public.current_branch());
drop policy if exists "payments_owner_write" on public.payments;
create policy "payments_owner_write" on public.payments for all
  to authenticated using (public.current_role() = 'owner' and branch_id = public.current_branch())
  with check (public.current_role() = 'owner' and branch_id = public.current_branch());

drop policy if exists "purchases_staff_all" on public.member_purchases;
drop policy if exists "purchases_staff_select" on public.member_purchases;
create policy "purchases_staff_select" on public.member_purchases for select
  to authenticated using (public.is_staff() and branch_id = public.current_branch());
drop policy if exists "purchases_staff_insert" on public.member_purchases;
create policy "purchases_staff_insert" on public.member_purchases for insert
  to authenticated with check (public.is_staff() and branch_id = public.current_branch());
drop policy if exists "purchases_staff_update" on public.member_purchases;
create policy "purchases_staff_update" on public.member_purchases for update
  to authenticated using (public.is_staff() and branch_id = public.current_branch())
  with check (public.is_staff() and branch_id = public.current_branch());
drop policy if exists "purchases_owner_delete" on public.member_purchases;
create policy "purchases_owner_delete" on public.member_purchases for delete
  to authenticated using (public.current_role() = 'owner' and branch_id = public.current_branch());

-- ----------------------------------------------------------------------------
-- ญ. จองและยกเลิกคลาสผ่าน book_class / cancel_booking เท่านั้น
--    (เขียนตรงจะข้ามการนับที่นั่งและคิวสำรอง) เว็บใช้สองฟังก์ชันนี้อยู่แล้ว
-- ----------------------------------------------------------------------------
drop policy if exists "bookings_member_insert" on public.class_bookings;
drop policy if exists "bookings_member_delete" on public.class_bookings;

-- ----------------------------------------------------------------------------
-- ฎ. รูปเว็บไซต์: เปิดรูปจากลิงก์ได้ตามเดิม แต่คนนอกไล่ดูรายชื่อไฟล์ทั้งหมดไม่ได้
--    (bucket เป็น public ลิงก์รูปไม่ต้องใช้ policy นี้ เจ้าของยังต้องใช้เพื่อลบรูป)
-- ----------------------------------------------------------------------------
drop policy if exists "site_media_public_read" on storage.objects;
drop policy if exists "site_media_owner_select" on storage.objects;
create policy "site_media_owner_select" on storage.objects for select
  to authenticated using (bucket_id = 'site-media' and public.current_role() = 'owner');

-- ----------------------------------------------------------------------------
-- ฏ. วันที่ตั้งต้นใช้เวลาไทย (เซิร์ฟเวอร์ฐานข้อมูลใช้เวลาสากล ช่วงตี 0-7 จะได้วันก่อนหน้า)
-- ----------------------------------------------------------------------------
alter table public.members alter column joined_date set default ((now() at time zone 'Asia/Bangkok')::date);
alter table public.pt_sessions alter column session_date set default ((now() at time zone 'Asia/Bangkok')::date);

commit;

-- ตรวจผลหลังรัน (ไม่บังคับ): ทั้งสามบรรทัดควรได้ 0
-- select count(*) from public.branches where checkin_token is not null;
-- select count(*) from pg_policies where policyname in ('site_media_public_read', 'payments_staff_all', 'purchases_staff_all');
-- select count(*) from information_schema.role_routine_grants where routine_name = 'self_checkin_by_name' and grantee in ('anon', 'authenticated', 'PUBLIC');
