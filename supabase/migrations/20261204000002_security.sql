-- RLS en todas las tablas (RNF-04). El catálogo solo se escribe con la clave de servicio.

do $$
declare t text;
begin
  -- Tablas propias del usuario: cada quien ve y escribe solo sus filas.
  foreach t in array array[
    'profiles', 'user_settings', 'legal_acceptances', 'push_subscriptions', 'user_programs',
    'routines', 'workout_sessions', 'session_sets', 'body_weights', 'body_measurements'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy own_rows on %I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;

  -- Igual, pero además el ejercicio referenciado debe ser visible para el usuario.
  foreach t in array array[
    'exercise_notes', 'routine_exercises', 'session_exercises', 'personal_records'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy own_rows on %1$I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid())
           and exists (select 1 from exercises e where e.id = %1$I.exercise_id))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;

  foreach t in array array['programs', 'program_days', 'catalog_imports'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy read_all on %I for select to authenticated using (true)', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;

alter table exercises enable row level security;
create policy read_visible on exercises for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy insert_own on exercises for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy update_own on exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy delete_own on exercises for delete to authenticated
  using (owner_id = (select auth.uid()));
revoke all on exercises from anon;
grant select, insert, update, delete on exercises to authenticated;

do $$
declare t text;
begin
  foreach t in array array['exercise_muscles', 'exercise_steps', 'exercise_alternatives'] loop
    execute format('alter table %I enable row level security', t);
    -- La subconsulta pasa por la RLS de exercises.
    execute format(
      'create policy read_visible on %1$I for select to authenticated
         using (exists (select 1 from exercises e where e.id = %1$I.exercise_id))', t);
    execute format(
      'create policy write_own on %1$I for all to authenticated
         using (exists (select 1 from exercises e
           where e.id = %1$I.exercise_id and e.owner_id = (select auth.uid())))
         with check (exists (select 1 from exercises e
           where e.id = %1$I.exercise_id and e.owner_id = (select auth.uid())))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
