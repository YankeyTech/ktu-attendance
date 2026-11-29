-- upgrade50.sql  (run after upgrade49.sql; safe to run twice)
-- Who may use the student app: an approved list of index numbers, plus admin tools for student accounts.

create table if not exists public.approved_students (
  index_number text primary key,
  full_name text,
  programme text,
  level text,
  added_at timestamptz not null default now()
);
alter table public.approved_students enable row level security;
drop policy if exists "admin reads approved list" on public.approved_students;
create policy "admin reads approved list" on public.approved_students for select to authenticated using (public.is_admin());

-- Registration: when an approved list exists, only an index on it may register; the list's name/programme/level win.
create or replace function public.student_register(p_index text, p_name text, p_programme text, p_level text, p_phone text default null) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare idx text := upper(trim(coalesce(p_index, ''))); ap public.approved_students; v_name text := trim(coalesce(p_name, '')); v_prog text := p_programme; v_lvl text := p_level;
begin
  if auth.uid() is null then return json_build_object('ok', false, 'error', 'Sign in first.'); end if;
  if exists (select 1 from public.profiles where id = auth.uid()) then return json_build_object('ok', false, 'error', 'Staff accounts cannot be used as student accounts.'); end if;
  if char_length(idx) not between 4 and 30 then return json_build_object('ok', false, 'error', 'Enter your index number.'); end if;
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
  values (auth.uid(), idx, v_name, v_prog, v_lvl, nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (user_id) do update set full_name = excluded.full_name, programme = excluded.programme, level = excluded.level, phone = excluded.phone;
  return json_build_object('ok', true);
end $function$;

-- Admin: add/update approved index numbers. p_rows = [{index, name, programme, level}, ...]
create or replace function public.admin_import_approved(p_rows jsonb) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb; n int := 0; i text;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 20000 then return json_build_object('ok', false, 'error', 'Send a list of up to 20000 rows.'); end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    i := upper(trim(coalesce(r->>'index', '')));
    if char_length(i) between 4 and 30 then
      insert into public.approved_students(index_number, full_name, programme, level)
      values (i, nullif(trim(r->>'name'), ''), nullif(trim(r->>'programme'), ''), nullif(trim(r->>'level'), ''))
      on conflict (index_number) do update set full_name = coalesce(excluded.full_name, public.approved_students.full_name),
        programme = coalesce(excluded.programme, public.approved_students.programme), level = coalesce(excluded.level, public.approved_students.level);
      n := n + 1;
    end if;
  end loop;
  perform public.audit('approved_import', n::text, null);
  return json_build_object('ok', true, 'count', n, 'total', (select count(*) from public.approved_students));
end $function$;

create or replace function public.admin_clear_approved() returns json
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  delete from public.approved_students;
  perform public.audit('approved_clear', null, null);
  return json_build_object('ok', true);
end $function$;

create or replace function public.admin_approved_count() returns json
language sql stable security definer set search_path to 'public' as $function$
  select case when public.is_admin() then json_build_object('count', (select count(*) from public.approved_students), 'accounts', (select count(*) from public.student_accounts)) else null end;
$function$;

-- Admin: list of student accounts with email and blocked state.
create or replace function public.admin_student_accounts() returns json
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  return (select coalesce(json_agg(x order by x.created_at desc), '[]'::json) from (
    select a.user_id, a.index_number, a.full_name, a.programme, a.level, a.phone, a.created_at, u.email,
           exists (select 1 from public.blocked_students b where b.kind = 'index' and b.value = a.index_number) as blocked,
           exists (select 1 from public.approved_students p where p.index_number = a.index_number) as approved
    from public.student_accounts a left join auth.users u on u.id = a.user_id limit 5000) x);
end $function$;

create or replace function public.admin_block_student_account(p_user uuid, p_block boolean) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare a public.student_accounts;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  select * into a from public.student_accounts where user_id = p_user;
  if not found then return json_build_object('ok', false, 'error', 'Account not found.'); end if;
  if p_block then
    insert into public.blocked_students(kind, value, reason) values ('index', a.index_number, 'Blocked from the admin page') on conflict (kind, value) do nothing;
  else
    delete from public.blocked_students where kind = 'index' and value = a.index_number;
  end if;
  perform public.audit(case when p_block then 'account_blocked' else 'account_unblocked' end, a.index_number, null);
  return json_build_object('ok', true);
end $function$;

-- Remove a wrong or duplicate account so the real student can register again.
create or replace function public.admin_delete_student_account(p_user uuid) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare a public.student_accounts;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  select * into a from public.student_accounts where user_id = p_user;
  if not found then return json_build_object('ok', false, 'error', 'Account not found.'); end if;
  if exists (select 1 from public.profiles where id = p_user) then return json_build_object('ok', false, 'error', 'This is a staff account.'); end if;
  delete from public.student_accounts where user_id = p_user;
  delete from auth.users where id = p_user;
  perform public.audit('account_deleted', a.index_number, null);
  return json_build_object('ok', true);
end $function$;

do $$ declare f text; begin
  foreach f in array array['admin_import_approved(jsonb)', 'admin_clear_approved()', 'admin_approved_count()', 'admin_student_accounts()', 'admin_block_student_account(uuid, boolean)', 'admin_delete_student_account(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
