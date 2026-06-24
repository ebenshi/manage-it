-- Table privileges for the Data API roles.
--
-- Supabase's newer default does NOT auto-expose tables created in the `public`
-- schema to the API roles (anon / authenticated / service_role). Row Level
-- Security (see 0002_rls.sql) gates *which rows* a caller may touch, but the
-- caller still needs table-level GRANTs to reach the table at all. Without these,
-- every PostgREST request — and the service_role admin client used by the edge
-- functions and the demo seed — fails with "permission denied for table".

-- authenticated users: row access is constrained by RLS policies.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- service_role bypasses RLS (used by edge functions / admin tooling) but still
-- needs table grants.
grant all on all tables in schema public to service_role;

-- sequences (for any serial/identity columns and PostgREST inserts).
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Keep future tables/sequences in this schema usable without another migration.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
