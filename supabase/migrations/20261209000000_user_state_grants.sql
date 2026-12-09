-- Newer Supabase projects do not grant table privileges automatically to tables made in SQL.
-- RLS policies decide which rows; these grants allow signed-in users to use the table at all.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.user_state to authenticated;
revoke all on table public.user_state from anon;
