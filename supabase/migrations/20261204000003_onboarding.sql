-- Alta de usuario, catálogo inicial de programas y fin del onboarding.

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;

revoke execute on function handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

insert into programs (id, name, level, days_per_week, weeks, description) values
  ('ppl', 'Push · Pull · Legs', 'Intermedio', 6, 8,
   'Cada grupo muscular dos veces por semana con alto volumen. Ideal para hipertrofia.'),
  ('upper-lower', 'Upper / Lower', 'Intermedio', 4, 10,
   'Torso y pierna alternados, con un día pesado y uno de volumen para cada uno.'),
  ('full-body', 'Full Body', 'Principiante', 3, 6,
   'Todo el cuerpo en cada sesión con los básicos. El mejor punto de partida.'),
  ('fuerza-5x5', 'Fuerza 5×5', 'Todos los niveles', 3, 12,
   'Sentadilla, banca, peso muerto y press con progresión lineal de carga.');

insert into program_days (program_id, weekday, routine_name)
select p.id, d.weekday, d.routine_name
from (values
  ('ppl', array['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', null]),
  ('upper-lower', array['Upper', 'Lower', null, 'Upper', 'Lower', null, null]),
  ('full-body', array['Full', null, 'Full', null, 'Full', null, null]),
  ('fuerza-5x5', array['A', null, 'B', null, 'A', null, null])
) as p(id, week)
cross join lateral unnest(p.week) with ordinality as d(routine_name, weekday);

-- Guarda perfil, peso inicial, ajustes, programa y aceptación legal en una sola
-- transacción (CA-M1-04). Es idempotente: repetirla no duplica peso ni programa.
create function complete_onboarding(payload jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  done_at timestamptz;
  tz text := coalesce(payload ->> 'timezone', 'America/Panama');
  today date;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from pg_timezone_names where name = tz) then
    tz := 'America/Panama';
  end if;
  today := (now() at time zone tz)::date;

  -- Bloquea la fila para que dos llamadas simultáneas no dupliquen datos.
  select onboarding_completed_at into done_at from profiles where user_id = uid for update;
  if not found then
    raise exception 'profile not found';
  end if;
  if done_at is not null then
    return;
  end if;

  update profiles set
    sex = (payload ->> 'sex')::sex_t,
    birth_date = (today - make_interval(years => (payload ->> 'age')::int))::date,
    height_cm = (payload ->> 'height_cm')::numeric,
    goal = (payload ->> 'goal')::goal_t,
    level = (payload ->> 'level')::level_t,
    place = (payload ->> 'place')::place_t,
    days_per_week = (payload ->> 'days_per_week')::smallint,
    session_minutes = (payload ->> 'session_minutes')::smallint,
    onboarding_completed_at = now()
  where user_id = uid;

  insert into user_settings (user_id, units, reminder_enabled, timezone)
  values (uid, (payload ->> 'units')::units_t, (payload ->> 'reminder_enabled')::boolean, tz)
  on conflict (user_id) do update set
    units = excluded.units,
    reminder_enabled = excluded.reminder_enabled,
    timezone = excluded.timezone;

  insert into body_weights (user_id, weight_kg) values (uid, (payload ->> 'weight_kg')::numeric);

  update user_programs set active = false where user_id = uid and active;
  insert into user_programs (user_id, program_id, started_on)
  values (uid, payload ->> 'program_id', today);

  insert into legal_acceptances (user_id, document, version, accepted_at)
  select uid, doc, payload ->> 'legal_version',
         coalesce((payload ->> 'legal_accepted_at')::timestamptz, now())
  from unnest(array['terms', 'privacy']) as doc
  on conflict do nothing;
end $$;

revoke execute on function complete_onboarding(jsonb) from public, anon;
grant execute on function complete_onboarding(jsonb) to authenticated;
