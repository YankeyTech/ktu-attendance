-- upgrade49.sql  (run after upgrade48.sql; safe to run twice)
-- Student accounts for the Android app. Students sign up with Supabase Auth (index@students.ktu.app + password),
-- then register their details here. Staff pages are not affected.

create table if not exists public.student_accounts (
  user_id uuid primary key,
  index_number text not null unique,
  full_name text not null,
  programme text not null,
  level text not null,
  phone text,
  created_at timestamptz not null default now()
);
alter table public.student_accounts enable row level security;
drop policy if exists "student reads own account" on public.student_accounts;
create policy "student reads own account" on public.student_accounts for select to authenticated using (user_id = auth.uid());
drop policy if exists "admin reads student accounts" on public.student_accounts;
create policy "admin reads student accounts" on public.student_accounts for select to authenticated using (public.is_admin());

create or replace function public.student_register(p_index text, p_name text, p_programme text, p_level text, p_phone text default null) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare idx text := upper(trim(coalesce(p_index, '')));
begin
  if auth.uid() is null then return json_build_object('ok', false, 'error', 'Sign in first.'); end if;
  if exists (select 1 from public.profiles where id = auth.uid()) then return json_build_object('ok', false, 'error', 'Staff accounts cannot be used as student accounts.'); end if;
  if char_length(idx) not between 4 and 30 then return json_build_object('ok', false, 'error', 'Enter your index number.'); end if;
  if char_length(trim(coalesce(p_name, ''))) < 3 then return json_build_object('ok', false, 'error', 'Enter your full name.'); end if;
  if char_length(coalesce(p_programme, '')) < 2 or char_length(coalesce(p_level, '')) < 2 then return json_build_object('ok', false, 'error', 'Choose your programme and level.'); end if;
  if exists (select 1 from public.student_accounts where index_number = idx and user_id <> auth.uid()) then return json_build_object('ok', false, 'error', 'This index number already has an account. Use Forgot password or see the admin.'); end if;
  insert into public.student_accounts(user_id, index_number, full_name, programme, level, phone)
  values (auth.uid(), idx, trim(p_name), p_programme, p_level, nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (user_id) do update set full_name = excluded.full_name, programme = excluded.programme, level = excluded.level, phone = excluded.phone;
  return json_build_object('ok', true);
end $function$;
revoke all on function public.student_register(text, text, text, text, text) from public, anon;
grant execute on function public.student_register(text, text, text, text, text) to authenticated;

create or replace function public.student_me() returns json language sql stable security definer set search_path to 'public' as $function$
  select to_json(a) from public.student_accounts a where a.user_id = auth.uid();
$function$;
revoke all on function public.student_me() from public, anon;
grant execute on function public.student_me() to authenticated;

-- Classes this student has checked in to, newest first.
create or replace function public.student_history(p_limit int default 100) returns json
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(json_agg(x order by x.checked_in_at desc), '[]'::json) from (
    select t.session_id, s.course, s.code, coalesce(p.full_name, p.email) as lecturer, t.checked_in_at, t.in_range, coalesce(t.late, false) as late,
           coalesce(t.manual, false) as manual, s.opens_at
    from public.attendance t
    join public.student_accounts a on a.index_number = t.index_number and a.user_id = auth.uid()
    join public.sessions s on s.id = t.session_id
    left join public.profiles p on p.id = s.owner
    order by t.checked_in_at desc limit greatest(1, least(coalesce(p_limit, 100), 500))
  ) x;
$function$;
revoke all on function public.student_history(int) from public, anon;
grant execute on function public.student_history(int) to authenticated;

-- Attendance per course: classes attended against classes held for this student's programme and level.
create or replace function public.student_summary() returns json
language sql stable security definer set search_path to 'public' as $function$
  with me as (select * from public.student_accounts where user_id = auth.uid()),
  held as (
    select s.id, s.course from public.sessions s, me
    where coalesce(s.archived, false) = false and s.opens_at <= now() and (
      (s.programme = me.programme and s.level = me.level)
      or (s.combined and exists (select 1 from jsonb_array_elements(coalesce(s.class_groups, '[]'::jsonb)) g
            where g->>'programme' = me.programme and (g->>'level' = me.level or g->>'level' = 'All levels'))))
    union
    select s.id, s.course from public.sessions s join public.attendance t on t.session_id = s.id join me on me.index_number = t.index_number
  )
  select coalesce(json_agg(r order by r.course), '[]'::json) from (
    select h.course, count(distinct h.id) as held,
           count(distinct h.id) filter (where exists (select 1 from public.attendance t, me where t.session_id = h.id and t.index_number = me.index_number)) as attended
    from held h group by h.course
  ) r;
$function$;
revoke all on function public.student_summary() from public, anon;
grant execute on function public.student_summary() to authenticated;

-- Open classes for this student's programme and level (one-tap check-in list).
create or replace function public.student_open_classes() returns json
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(json_agg(x order by x.closes_at), '[]'::json) from (
    select s.code, s.course, coalesce(p.full_name, p.email) as lecturer, s.closes_at, coalesce(s.rotating, false) as rotating,
           exists (select 1 from public.attendance t join public.student_accounts a on a.index_number = t.index_number and a.user_id = auth.uid() where t.session_id = s.id) as done
    from public.sessions s join public.student_accounts me on me.user_id = auth.uid()
    left join public.profiles p on p.id = s.owner
    where s.opens_at <= now() and s.closes_at > now() and coalesce(s.archived, false) = false and (
      (s.programme = me.programme and s.level = me.level)
      or (s.combined and exists (select 1 from jsonb_array_elements(coalesce(s.class_groups, '[]'::jsonb)) g
            where g->>'programme' = me.programme and (g->>'level' = me.level or g->>'level' = 'All levels'))))
  ) x;
$function$;
revoke all on function public.student_open_classes() from public, anon;
grant execute on function public.student_open_classes() to authenticated;
