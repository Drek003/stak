-- Programas propios y dejar de seguir un programa sin activar otro.
-- Un programa propio es una fila de `programs` con dueño: así `user_programs.program_id` y
-- `routines.program_id` siguen apuntando a una fila real. Las filas del catálogo (sin dueño)
-- no cambian y nadie puede modificarlas.

alter table programs
  add column owner_id uuid references auth.users on delete cascade,
  add column created_at timestamptz not null default now(),
  add column archived_at timestamptz;

-- Un programa propio solo tiene nombre y duración; el resto es del catálogo.
alter table programs
  alter column level drop not null,
  alter column days_per_week drop not null,
  alter column description drop not null;
alter table programs add constraint programs_own_valid
  check (owner_id is null or (length(trim(name)) > 0 and weeks between 1 and 52));
create index programs_owner on programs (owner_id) where owner_id is not null;

drop policy read_all on programs;
create policy read_visible on programs for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy insert_own on programs for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy update_own on programs for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
grant insert, update on programs to authenticated;

create or replace function sync_push(changes jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  item jsonb;
  child jsonb;
  child_set jsonb;
  pos int;
  set_pos int;
  entry record;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  item := changes -> 'profile';
  if item is not null then
    update profiles set
      name = item ->> 'name',
      sex = (item ->> 'sex')::sex_t,
      birth_date = (item ->> 'birthDate')::date,
      height_cm = (item ->> 'heightCm')::numeric,
      goal = (item ->> 'goal')::goal_t,
      level = (item ->> 'level')::level_t,
      place = (item ->> 'place')::place_t,
      days_per_week = (item ->> 'daysPerWeek')::smallint,
      session_minutes = (item ->> 'sessionMinutes')::smallint,
      weight_goal_kg = (item ->> 'weightGoalKg')::numeric
    where user_id = uid;
  end if;

  item := changes -> 'settings';
  if item is not null then
    update user_settings set
      units = (item ->> 'units')::units_t,
      week_start = (item ->> 'weekStart')::week_start_t,
      default_rest_sec = (item ->> 'defaultRestSec')::smallint,
      reminder_enabled = (item ->> 'reminderEnabled')::boolean,
      reminder_time = (item ->> 'reminderTime')::time,
      timezone = item ->> 'timezone'
    where user_id = uid;
  end if;

  -- Programas propios: van antes que el programa activo y que las rutinas, que los referencian.
  -- Solo se tocan filas propias: un programa del catálogo o ajeno se ignora.
  for item in select * from jsonb_array_elements(coalesce(changes -> 'programs', '[]')) loop
    insert into programs (id, owner_id, name, weeks, created_at, archived_at)
    values (item ->> 'id', uid, item ->> 'name', (item ->> 'weeks')::smallint,
            (item ->> 'createdAt')::timestamptz, (item ->> 'archivedAt')::timestamptz)
    on conflict (id) do update set
      name = excluded.name, weeks = excluded.weeks, archived_at = excluded.archived_at
      where programs.owner_id = uid;
  end loop;

  -- "program": null = la persona dejó de seguir un programa sin elegir otro.
  item := changes -> 'program';
  if jsonb_typeof(item) = 'null' then
    update user_programs set active = false where user_id = uid and active;
  elsif jsonb_typeof(item) = 'object' then
    update user_programs set active = false
      where user_id = uid and active and id <> (item ->> 'id')::uuid;
    insert into user_programs (id, user_id, program_id, started_on)
    values ((item ->> 'id')::uuid, uid, item ->> 'programId', (item ->> 'startedOn')::date)
    on conflict (id) do update set
      program_id = excluded.program_id, started_on = excluded.started_on, active = true;
  end if;

  for item in select * from jsonb_array_elements(coalesce(changes -> 'exercises', '[]')) loop
    insert into exercises (id, owner_id, name_es, muscle_group, equipment, tracking_type, search_text, archived_at)
    values ((item ->> 'id')::uuid, uid, item ->> 'name', (item ->> 'group')::muscle_group_t,
            (item ->> 'equipment')::equipment_t, (item ->> 'tracking')::tracking_t,
            lower(item ->> 'name'), (item ->> 'archivedAt')::timestamptz)
    on conflict (id) do update set
      name_es = excluded.name_es, muscle_group = excluded.muscle_group, equipment = excluded.equipment,
      tracking_type = excluded.tracking_type, search_text = excluded.search_text, archived_at = excluded.archived_at;
  end loop;

  for entry in select * from jsonb_each_text(coalesce(changes -> 'notes', '{}')) loop
    if trim(entry.value) = '' then
      delete from exercise_notes where user_id = uid and exercise_id = resolve_exercise(entry.key);
    else
      insert into exercise_notes (user_id, exercise_id, note)
      values (uid, resolve_exercise(entry.key), entry.value)
      on conflict (user_id, exercise_id) do update set note = excluded.note, updated_at = now();
    end if;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(changes -> 'routines', '[]')) loop
    insert into routines (id, user_id, name, program_id, weekdays, position, created_at, archived_at)
    values ((item ->> 'id')::uuid, uid, item ->> 'name', item ->> 'programId',
            array(select jsonb_array_elements_text(item -> 'weekdays')::smallint),
            (item ->> 'position')::smallint, (item ->> 'createdAt')::timestamptz, (item ->> 'archivedAt')::timestamptz)
    on conflict (id) do update set
      name = excluded.name, program_id = excluded.program_id, weekdays = excluded.weekdays,
      position = excluded.position, archived_at = excluded.archived_at;
    delete from routine_exercises where routine_id = (item ->> 'id')::uuid and user_id = uid;
    pos := 0;
    for child in select * from jsonb_array_elements(item -> 'exercises') loop
      pos := pos + 1;
      insert into routine_exercises (id, user_id, routine_id, exercise_id, position, sets, reps_min, reps_max, rest_sec)
      values ((child ->> 'id')::uuid, uid, (item ->> 'id')::uuid, resolve_exercise(child ->> 'exercise'), pos,
              (child ->> 'sets')::smallint, (child ->> 'repsMin')::smallint, (child ->> 'repsMax')::smallint,
              (child ->> 'restSec')::smallint);
    end loop;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(changes -> 'sessions', '[]')) loop
    insert into workout_sessions (id, user_id, routine_id, routine_name, started_at, ended_at, local_date, status, effort)
    values ((item ->> 'id')::uuid, uid,
            (select id from routines where id = (item ->> 'routineId')::uuid and user_id = uid),
            item ->> 'routineName', (item ->> 'startedAt')::timestamptz, (item ->> 'endedAt')::timestamptz,
            (item ->> 'localDate')::date, 'completed', (item ->> 'effort')::smallint)
    on conflict (id) do update set
      routine_id = excluded.routine_id, routine_name = excluded.routine_name, started_at = excluded.started_at,
      ended_at = excluded.ended_at, local_date = excluded.local_date, effort = excluded.effort;
    delete from session_exercises where session_id = (item ->> 'id')::uuid and user_id = uid;
    pos := 0;
    for child in select * from jsonb_array_elements(item -> 'exercises') loop
      pos := pos + 1;
      insert into session_exercises (id, user_id, session_id, exercise_id, position, rest_sec, notes)
      values ((child ->> 'id')::uuid, uid, (item ->> 'id')::uuid, resolve_exercise(child ->> 'exercise'), pos,
              (child ->> 'restSec')::smallint, child ->> 'notes');
      set_pos := 0;
      for child_set in select * from jsonb_array_elements(child -> 'sets') loop
        set_pos := set_pos + 1;
        insert into session_sets (id, user_id, session_exercise_id, position, weight_kg, reps, duration_sec, distance_m, completed)
        values ((child_set ->> 'id')::uuid, uid, (child ->> 'id')::uuid, set_pos,
                (child_set ->> 'weightKg')::numeric, (child_set ->> 'reps')::smallint,
                (child_set ->> 'durationSec')::int, (child_set ->> 'distanceM')::numeric,
                (child_set ->> 'completed')::boolean);
      end loop;
    end loop;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(changes -> 'weights', '[]')) loop
    insert into body_weights (id, user_id, weight_kg, measured_at, fasted)
    values ((item ->> 'id')::uuid, uid, (item ->> 'weightKg')::numeric,
            (item ->> 'measuredAt')::timestamptz, (item ->> 'fasted')::boolean)
    on conflict (id) do update set
      weight_kg = excluded.weight_kg, measured_at = excluded.measured_at, fasted = excluded.fasted;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(changes -> 'measurements', '[]')) loop
    insert into body_measurements (id, user_id, type, value_cm, measured_on)
    values ((item ->> 'id')::uuid, uid, (item ->> 'type')::measurement_t,
            (item ->> 'valueCm')::numeric, (item ->> 'date')::date)
    on conflict (id) do update set
      type = excluded.type, value_cm = excluded.value_cm, measured_on = excluded.measured_on;
  end loop;

  delete from workout_sessions where user_id = uid
    and id in (select jsonb_array_elements_text(coalesce(changes -> 'deletedSessions', '[]'))::uuid);
  delete from body_weights where user_id = uid
    and id in (select jsonb_array_elements_text(coalesce(changes -> 'deletedWeights', '[]'))::uuid);
  delete from body_measurements where user_id = uid
    and id in (select jsonb_array_elements_text(coalesce(changes -> 'deletedMeasurements', '[]'))::uuid);
end $$;

-- Todo lo del usuario en una sola respuesta (sin el tope de 1000 filas de la API).
-- null = onboarding pendiente.
create or replace function sync_pull() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'name', p.name, 'sex', p.sex, 'birthDate', p.birth_date, 'heightCm', p.height_cm, 'goal', p.goal,
      'level', p.level, 'place', p.place, 'daysPerWeek', p.days_per_week, 'sessionMinutes', p.session_minutes,
      'weightGoalKg', p.weight_goal_kg, 'createdAt', p.created_at),
    'settings', (select jsonb_build_object(
      'units', s.units, 'weekStart', s.week_start, 'defaultRestSec', s.default_rest_sec,
      'reminderEnabled', s.reminder_enabled, 'reminderTime', to_char(s.reminder_time, 'HH24:MI'),
      'timezone', s.timezone) from user_settings s where s.user_id = p.user_id),
    'program', (select jsonb_build_object('id', u.id, 'programId', u.program_id, 'startedOn', u.started_on)
      from user_programs u where u.user_id = p.user_id and u.active),
    'programs', coalesce((select jsonb_agg(jsonb_build_object(
        'id', g.id, 'name', g.name, 'weeks', g.weeks, 'createdAt', g.created_at, 'archivedAt', g.archived_at)
        order by g.created_at, g.id)
      from programs g where g.owner_id = p.user_id), '[]'),
    'exercises', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'name', e.name_es, 'group', e.muscle_group, 'equipment', e.equipment,
        'tracking', e.tracking_type, 'archivedAt', e.archived_at) order by e.created_at)
      from exercises e where e.owner_id = p.user_id), '[]'),
    'notes', coalesce((select jsonb_object_agg(exercise_key(n.exercise_id), n.note)
      from exercise_notes n where n.user_id = p.user_id), '{}'),
    'routines', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'name', r.name, 'programId', r.program_id, 'weekdays', to_jsonb(r.weekdays),
        'position', r.position, 'createdAt', r.created_at, 'archivedAt', r.archived_at,
        'exercises', coalesce((select jsonb_agg(jsonb_build_object(
            'id', x.id, 'exercise', exercise_key(x.exercise_id), 'sets', x.sets,
            'repsMin', x.reps_min, 'repsMax', x.reps_max, 'restSec', x.rest_sec) order by x.position)
          from routine_exercises x where x.routine_id = r.id), '[]')) order by r.position, r.created_at)
      from routines r where r.user_id = p.user_id), '[]'),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object(
        'id', w.id, 'routineId', w.routine_id, 'routineName', w.routine_name, 'startedAt', w.started_at,
        'endedAt', w.ended_at, 'localDate', w.local_date, 'effort', w.effort,
        'exercises', coalesce((select jsonb_agg(jsonb_build_object(
            'id', x.id, 'exercise', exercise_key(x.exercise_id), 'restSec', x.rest_sec, 'notes', x.notes,
            'sets', coalesce((select jsonb_agg(jsonb_build_object(
                'id', t.id, 'weightKg', t.weight_kg, 'reps', t.reps, 'durationSec', t.duration_sec,
                'distanceM', t.distance_m, 'completed', t.completed) order by t.position)
              from session_sets t where t.session_exercise_id = x.id), '[]')) order by x.position)
          from session_exercises x where x.session_id = w.id), '[]')) order by w.started_at)
      from workout_sessions w where w.user_id = p.user_id and w.status = 'completed'), '[]'),
    'weights', coalesce((select jsonb_agg(jsonb_build_object(
        'id', b.id, 'weightKg', b.weight_kg, 'measuredAt', b.measured_at, 'fasted', b.fasted) order by b.measured_at)
      from body_weights b where b.user_id = p.user_id), '[]'),
    'measurements', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'type', m.type, 'valueCm', m.value_cm, 'date', m.measured_on) order by m.measured_on, m.id)
      from body_measurements m where m.user_id = p.user_id), '[]')
  )
  from profiles p
  where p.user_id = (select auth.uid()) and p.onboarding_completed_at is not null
$$;

revoke execute on function sync_push(jsonb), sync_pull() from public, anon;
grant execute on function sync_push(jsonb), sync_pull() to authenticated;
