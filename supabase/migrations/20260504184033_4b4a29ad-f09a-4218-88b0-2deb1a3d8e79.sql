
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE POLICY "Admins read roles" ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Appointments
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_date date NOT NULL,
  time_slot text NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  car text NOT NULL,
  service text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (appointment_date, time_slot)
);
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Public can insert (book)
CREATE POLICY "Anyone can book" ON public.appointments FOR INSERT
  WITH CHECK (true);

-- Admin: full access
CREATE POLICY "Admin select all" ON public.appointments FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin update" ON public.appointments FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin delete" ON public.appointments FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Public-facing view: only date + slot of taken bookings, no PII
CREATE VIEW public.taken_slots WITH (security_invoker=on) AS
  SELECT appointment_date, time_slot
  FROM public.appointments
  WHERE status = 'confirmed';

-- Allow anon to read taken_slots by giving SELECT via separate policy on appointments
-- (security_invoker view inherits caller perms; we need an anon SELECT policy that hides PII)
-- Instead, expose via a SECURITY DEFINER function:
CREATE OR REPLACE FUNCTION public.get_taken_slots(_date date)
RETURNS TABLE(time_slot text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT time_slot FROM public.appointments
  WHERE appointment_date = _date AND status = 'confirmed'
$$;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER appointments_updated_at BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
