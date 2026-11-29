-- Update 62: an email that belongs to a student account can never become a staff account.
create or replace function public.profiles_no_student() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if exists (select 1 from public.student_accounts a where a.user_id = new.id)
     or (new.email is not null and exists (select 1 from public.student_accounts a join auth.users u on u.id = a.user_id where lower(u.email) = lower(new.email))) then
    raise exception 'This email already belongs to a student account, so it cannot be used as a lecturer or admin account. Use a different email.';
  end if;
  return new;
end $function$;
drop trigger if exists trg_profiles_no_student on public.profiles;
create trigger trg_profiles_no_student before insert or update of role, email on public.profiles for each row execute function public.profiles_no_student();
