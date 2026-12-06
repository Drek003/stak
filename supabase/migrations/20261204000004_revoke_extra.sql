-- Supabase concede TRUNCATE, REFERENCES y TRIGGER por defecto en las tablas de public.
-- La app no los usa y TRUNCATE se salta la RLS: se retiran, también para tablas futuras.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
