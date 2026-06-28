-- 0005_security_hardening.sql
-- Resolves Supabase security advisors:
--   0011 function_search_path_mutable  -> pin search_path on the trigger functions
--   0028/0029 *_security_definer_function_executable -> these are TRIGGER functions,
--     not meant to be called as RPCs; revoke EXECUTE from the API roles. The
--     triggers still fire (they run as the function owner), but anon/authenticated
--     can no longer invoke them via /rest/v1/rpc.

alter function public.set_updated_at() set search_path = '';
alter function public.handle_new_user() set search_path = '';

revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
