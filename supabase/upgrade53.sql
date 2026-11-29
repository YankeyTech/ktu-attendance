-- Update 63: students must never become lecturers.
-- 1) stop any automatic "create a lecturer profile for every new user" trigger on auth.users
do $$ declare t record; begin
  for t in select tg.tgname from pg_trigger tg join pg_proc p on p.oid = tg.tgfoid
           where tg.tgrelid = 'auth.users'::regclass and not tg.tgisinternal and p.prosrc ilike '%profiles%' loop
    execute format('drop trigger %I on auth.users', t.tgname);
  end loop;
end $$;

-- 2) remove lecturer profiles that were created automatically for people who signed up as students
--    (never invited by the admin, own no classes). The list of removed emails is shown below.
with d as (
  delete from public.profiles p using auth.users u
  where u.id = p.id and p.role = 'lecturer' and u.invited_at is null
    and not exists (select 1 from public.sessions s where s.owner = p.id)
  returning p.email)
select coalesce(string_agg(email, ', '), '(none)') as removed_wrong_lecturer_profiles from d;

-- 3) sign-up details: if such a profile slipped in again, clear it instead of blocking the student
create or replace function public.student_register(p_index text, p_name text, p_programme text, p_level text, p_phone text default null) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare idx text := upper(trim(coalesce(p_index, ''))); ap public.approved_students; v_name text := trim(coalesce(p_name, '')); v_prog text := p_programme; v_lvl text := p_level;
begin
  if auth.uid() is null then return json_build_object('ok', false, 'error', 'Sign in first.'); end if;
  -- A profile that was created automatically at sign-up (never invited, never taught) is not a real staff account: remove it.
  delete from public.profiles p using auth.users u where p.id = auth.uid() and u.id = p.id and p.role = 'lecturer' and u.invited_at is null
    and not exists (select 1 from public.sessions s where s.owner = p.id);
  if exists (select 1 from public.profiles where id = auth.uid()) then return json_build_object('ok', false, 'error', 'Staff accounts cannot be used as student accounts.'); end if;
  if char_length(idx) not between 4 and 30 then return json_build_object('ok', false, 'error', 'Enter your index number.'); end if;
  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 9 then return json_build_object('ok', false, 'error', 'Enter your phone number (at least 9 digits).'); end if;
  if exists (select 1 from public.blocked_students where kind = 'index' and value = idx) then return json_build_object('ok', false, 'error', 'This index number is blocked. Please see the admin.'); end if;
  if exists (select 1 from public.approved_students) then
    select * into ap from public.approved_students where index_number = idx;
    if not found then return json_build_object('ok', false, 'error', 'Your index number is not on the approved list. Check it, or see the admin.'); end if;
    v_name := coalesce(nullif(trim(ap.full_name), ''), v_name); v_prog := coalesce(nullif(ap.programme, ''), v_prog); v_lvl := coalesce(nullif(ap.level, ''), v_lvl);
  end if;
  if char_length(v_name) < 3 then return json_build_object('ok', false, 'error', 'Enter your full name.'); end if;
  if char_length(coalesce(v_prog, '')) < 2 or char_length(coalesce(v_lvl, '')) < 2 then return json_build_object('ok', false, 'error', 'Choose your programme and level.'); end if;
  if exists (select 1 from public.student_accounts where index_number = idx and user_id <> auth.uid()) then return json_build_object('ok', false, 'error', 'This index number already has an account. Use Forgot password, or see the admin if it is not yours.'); end if;
  insert into public.student_accounts(user_id, index_number, full_name, programme, level, phone)
  values (auth.uid(), idx, v_name, v_prog, v_lvl, trim(p_phone))
  on conflict (user_id) do update set full_name = excluded.full_name, programme = excluded.programme, level = excluded.level, phone = excluded.phone;
  return json_build_object('ok', true);
end $function$;

notify pgrst, 'reload schema';
