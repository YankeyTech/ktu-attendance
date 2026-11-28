-- upgrade47.sql  (run after upgrade46.sql; safe to run twice)
-- Lecturers and the admin can also correct the COURSE of a class (together with programme and level).

-- Correct the course, programme and level of a class (single or combined), also after it has ended. Locked classes stay admin-only (lock_guard).
create or replace function public.edit_class_details(p_id uuid, p_course text, p_combined boolean, p_programme text, p_level text, p_groups jsonb)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare s public.sessions; g jsonb; clean jsonb := '[]'::jsonb; was text;
begin
  select * into s from public.sessions where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'Class not found.'); end if;
  if s.owner is distinct from auth.uid() and not public.is_admin() then return json_build_object('ok', false, 'error', 'Only the lecturer who started this class (or the admin) can change it.'); end if;
  if p_course is null or char_length(trim(p_course)) not between 2 and 120 then return json_build_object('ok', false, 'error', 'Enter the course name.'); end if;
  was := s.course || ' | ' || case when s.combined then 'combined: ' || coalesce(s.class_groups::text, '') else coalesce(s.programme, '') || ' ' || coalesce(s.level, '') end;
  if p_combined then
    if p_groups is null or jsonb_typeof(p_groups) <> 'array' or jsonb_array_length(p_groups) = 0 or jsonb_array_length(p_groups) > 30 then
      return json_build_object('ok', false, 'error', 'Add at least one programme and level to the combined class.');
    end if;
    for g in select * from jsonb_array_elements(p_groups) loop
      if char_length(coalesce(g->>'programme', '')) not between 2 and 120 or char_length(coalesce(g->>'level', '')) not between 2 and 30 then
        return json_build_object('ok', false, 'error', 'Every group needs a programme and a level.');
      end if;
      clean := clean || jsonb_build_array(jsonb_build_object('programme', g->>'programme', 'level', g->>'level'));
    end loop;
    update public.sessions set course = trim(p_course), combined = true, class_groups = clean, programme = null, level = null where id = p_id;
  else
    if char_length(coalesce(p_programme, '')) not between 2 and 120 or char_length(coalesce(p_level, '')) not between 2 and 30 then
      return json_build_object('ok', false, 'error', 'Choose the programme and the level.');
    end if;
    update public.sessions set course = trim(p_course), combined = false, class_groups = null, programme = p_programme, level = p_level where id = p_id;
  end if;
  perform public.audit('class_details_edit', trim(p_course), was);
  return json_build_object('ok', true);
end $function$;
revoke all on function public.edit_class_details(uuid, text, boolean, text, text, jsonb) from public, anon;
grant execute on function public.edit_class_details(uuid, text, boolean, text, text, jsonb) to authenticated;
