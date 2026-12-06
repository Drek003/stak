-- Stak: esquema base (M1 a M5 y M8). Los pesos se guardan en kg y las medidas en cm (RN-10).
-- Las tablas resumen de estadísticas (M7) se añadirán en su fase.

create type units_t as enum ('imperial', 'metric');
create type week_start_t as enum ('monday', 'sunday');
create type sex_t as enum ('male', 'female', 'other');
create type goal_t as enum ('muscle', 'strength', 'fat_loss', 'maintain');
create type level_t as enum ('beginner', 'intermediate', 'advanced');
create type place_t as enum ('gym', 'basic_gym', 'home');
create type muscle_group_t as enum ('chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio');
create type equipment_t as enum (
  'barbell', 'dumbbell', 'cable', 'machine', 'body_weight',
  'band', 'kettlebell', 'weighted', 'stability_ball', 'other'
);
create type tracking_t as enum ('weight_reps', 'reps', 'time', 'distance');
create type session_status_t as enum ('in_progress', 'completed', 'discarded');
create type record_t as enum ('max_weight', 'best_set', 'max_reps_at_weight', 'best_1rm');
create type measurement_t as enum ('chest', 'arm', 'waist', 'thigh', 'shoulders', 'hips');

-- ── M1 / M2 ────────────────────────────────────────────────────────────────

create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text,
  sex sex_t,
  -- El onboarding pide la edad: la fecha es aproximada (hoy menos la edad).
  birth_date date,
  height_cm numeric(5, 2) check (height_cm between 100 and 250),
  goal goal_t,
  level level_t,
  place place_t,
  days_per_week smallint check (days_per_week between 3 and 7),
  session_minutes smallint check (session_minutes in (45, 60, 75, 90)),
  weight_goal_kg numeric(6, 3) check (weight_goal_kg between 22 and 320),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  units units_t not null default 'imperial',
  week_start week_start_t not null default 'monday', -- P-19: lo elige el usuario
  default_rest_sec smallint not null default 90 check (default_rest_sec in (60, 90, 120, 150, 180)),
  reminder_enabled boolean not null default false,
  reminder_time time not null default '06:00',
  timezone text not null default 'America/Panama'
);

create table legal_acceptances (
  user_id uuid not null references auth.users on delete cascade,
  document text not null check (document in ('terms', 'privacy')),
  version text not null,
  accepted_at timestamptz not null default now(),
  primary key (user_id, document, version)
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ── M3 ─────────────────────────────────────────────────────────────────────

create table catalog_imports (
  id bigint generated always as identity primary key,
  commit_hash text not null,
  exercise_count integer not null,
  imported_at timestamptz not null default now()
);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  source_id text unique,                     -- id del dataset; nulo en ejercicios propios
  owner_id uuid references auth.users on delete cascade, -- nulo = catálogo
  name_en text,
  name_es text,
  muscle_group muscle_group_t not null,
  target text,
  equipment equipment_t not null,
  equipment_detail text,
  tracking_type tracking_t not null default 'weight_reps',
  image_path text,
  gif_path text,
  attribution text,
  search_text text not null default '',
  archived_at timestamptz,                   -- RN-15: se archiva, no se borra
  created_at timestamptz not null default now(),
  check (coalesce(name_es, name_en) is not null),
  check ((owner_id is null) = (source_id is not null))
);

create unique index exercises_own_name on exercises (owner_id, lower(coalesce(name_es, name_en)))
  where owner_id is not null and archived_at is null; -- CA-M3-02
create index exercises_owner on exercises (owner_id);

create table exercise_muscles (
  exercise_id uuid not null references exercises on delete cascade,
  muscle text not null,
  role text not null check (role in ('primary', 'secondary')),
  primary key (exercise_id, muscle, role)
);

create table exercise_steps (
  exercise_id uuid not null references exercises on delete cascade,
  lang text not null,
  position smallint not null,
  body text not null,
  primary key (exercise_id, lang, position)
);

create table exercise_alternatives (
  exercise_id uuid not null references exercises on delete cascade,
  alternative_id uuid not null references exercises on delete cascade,
  position smallint not null check (position between 1 and 5),
  primary key (exercise_id, alternative_id)
);

create table exercise_notes (
  user_id uuid not null references auth.users on delete cascade,
  exercise_id uuid not null references exercises on delete cascade,
  note text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

-- ── M4 ─────────────────────────────────────────────────────────────────────

create table programs (
  id text primary key,
  name text not null,
  level text not null,
  days_per_week smallint not null,
  weeks smallint not null,
  description text not null
);

create table program_days (
  program_id text not null references programs on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1 = lunes
  routine_name text,                                          -- nulo = descanso
  primary key (program_id, weekday)
);

create table user_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  program_id text not null references programs,
  started_on date not null,
  active boolean not null default true,
  completed_at timestamptz,
  unique (id, user_id)
);
create unique index user_programs_one_active on user_programs (user_id) where active; -- RN-09

-- Las claves foráneas compuestas (id, user_id) impiden colgar filas propias de datos ajenos.
create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  program_id text references programs,
  weekdays smallint[] not null default '{}',
  position smallint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index routines_user on routines (user_id);

create table routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  routine_id uuid not null,
  exercise_id uuid not null references exercises,
  position smallint not null,
  sets smallint not null check (sets between 1 and 10),
  reps_min smallint not null check (reps_min > 0),
  reps_max smallint not null,
  rest_sec smallint not null check (rest_sec between 45 and 180),
  check (reps_max >= reps_min),
  foreign key (routine_id, user_id) references routines (id, user_id) on delete cascade
);
create index routine_exercises_routine on routine_exercises (routine_id);

-- ── M5 ─────────────────────────────────────────────────────────────────────

create table workout_sessions (
  id uuid primary key default gen_random_uuid(), -- lo genera el cliente: sincronizar es idempotente
  user_id uuid not null references auth.users on delete cascade,
  routine_id uuid,
  routine_name text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  local_date date not null,                      -- día en que empezó (CA-M6-02)
  status session_status_t not null default 'in_progress',
  effort smallint check (effort between 1 and 5),
  unique (id, user_id),
  foreign key (routine_id, user_id) references routines (id, user_id) on delete set null (routine_id)
);
create unique index workout_sessions_one_open on workout_sessions (user_id)
  where status = 'in_progress'; -- RN-09
create index workout_sessions_user_started on workout_sessions (user_id, started_at);

create table session_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  session_id uuid not null,
  exercise_id uuid not null references exercises,
  position smallint not null,
  rest_sec smallint not null,
  notes text,
  unique (id, user_id),
  foreign key (session_id, user_id) references workout_sessions (id, user_id) on delete cascade
);
create index session_exercises_session on session_exercises (session_id);
create index session_exercises_user_exercise on session_exercises (user_id, exercise_id);

create table session_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  session_exercise_id uuid not null,
  position smallint not null,
  weight_kg numeric(7, 3) check (weight_kg >= 0),
  reps smallint check (reps >= 0),
  duration_sec integer check (duration_sec >= 0),
  distance_m numeric(9, 2) check (distance_m >= 0),
  completed boolean not null default false,
  foreign key (session_exercise_id, user_id) references session_exercises (id, user_id) on delete cascade
);
create index session_sets_exercise on session_sets (session_exercise_id);

create table personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  exercise_id uuid not null references exercises,
  session_id uuid not null,
  type record_t not null,
  value numeric(10, 3) not null,
  weight_kg numeric(7, 3),
  achieved_at timestamptz not null default now(),
  foreign key (session_id, user_id) references workout_sessions (id, user_id) on delete cascade
);
create index personal_records_user_exercise on personal_records (user_id, exercise_id);

-- ── M8 ─────────────────────────────────────────────────────────────────────

create table body_weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  weight_kg numeric(6, 3) not null check (weight_kg between 22 and 320),
  measured_at timestamptz not null default now(),
  fasted boolean not null default false
);
create index body_weights_user on body_weights (user_id, measured_at desc);

create table body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type measurement_t not null,
  value_cm numeric(5, 2) not null check (value_cm > 0),
  measured_on date not null default current_date
);
create index body_measurements_user on body_measurements (user_id, type, measured_on desc);
