
-- Restrict execute on get_taken_slots to anon/authenticated explicitly (it's intentionally public-readable)
-- and on has_role (only used internally in policies)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticator, service_role;

-- Ensure trigger function has search_path set
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- Disable signup (only existing admin can sign in)
-- Done via configure_auth tool below.
