-- upgrade48.sql  (run after upgrade47.sql; safe to run twice)
-- Admin review of far-away / suspicious check-ins: change a decision at any time.

-- A blocked/pending attempt: allow (inside), add as outside, or reject (also removes a check-in that came from an earlier approval).
create or replace function public.admin_review_attempt(p_id uuid, p_action text) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare b public.blocked_attempts; s public.sessions; n int := 0;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  if p_action not in ('allow', 'outside', 'reject') then return json_build_object('ok', false, 'error', 'Unknown action.'); end if;
  select * into b from public.blocked_attempts where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'Attempt not found.'); end if;
  select * into s from public.sessions where id = b.session_id;
  if p_action in ('allow', 'outside') then
    insert into public.attendance(session_id, index_number, programme, student_name, level, lat, lng, accuracy_m, distance_m, in_range, manual, note, device_id)
    values (b.session_id, b.index_number, coalesce(b.programme, s.programme, '-'), coalesce(b.student_name, b.index_number), coalesce(b.level, s.level, '-'),
            b.lat, b.lng, b.accuracy_m, b.distance_m, p_action = 'allow', true,
            case when p_action = 'allow' then 'Allowed by admin after review' else 'Added by admin as outside the class area' end, b.device_id)
    on conflict (session_id, index_number) do update set in_range = (p_action = 'allow'), manual = true,
      note = case when p_action = 'allow' then 'Allowed by admin after review' else 'Added by admin as outside the class area' end;
    update public.blocked_attempts set status = 'allowed', decided_at = now() where id = p_id;
  else
    delete from public.attendance where session_id = b.session_id and index_number = b.index_number and coalesce(manual, false);
    get diagnostics n = row_count;
    update public.blocked_attempts set status = 'rejected', decided_at = now() where id = p_id;
  end if;
  perform public.audit('review_attempt_' || p_action, b.index_number, s.course);
  return json_build_object('ok', true, 'removed', n);
end $function$;
revoke all on function public.admin_review_attempt(uuid, text) from public, anon;
grant execute on function public.admin_review_attempt(uuid, text) to authenticated;

-- An existing check-in: mark inside, mark outside, or remove it.
create or replace function public.admin_review_checkin(p_id uuid, p_action text) returns json
language plpgsql security definer set search_path to 'public' as $function$
declare a public.attendance; c text;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  if p_action not in ('inside', 'outside', 'remove') then return json_build_object('ok', false, 'error', 'Unknown action.'); end if;
  select * into a from public.attendance where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'Check-in not found.'); end if;
  select course into c from public.sessions where id = a.session_id;
  if p_action = 'remove' then
    delete from public.attendance where id = p_id;
  else
    update public.attendance set in_range = (p_action = 'inside'), manual = true,
      note = case when p_action = 'inside' then 'Marked inside by admin after review' else 'Marked outside by admin after review' end where id = p_id;
  end if;
  perform public.audit('review_checkin_' || p_action, a.index_number, c);
  return json_build_object('ok', true);
end $function$;
revoke all on function public.admin_review_checkin(uuid, text) from public, anon;
grant execute on function public.admin_review_checkin(uuid, text) to authenticated;
