-- Per-date availability config
CREATE TABLE public.availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL UNIQUE,
  is_open boolean NOT NULL DEFAULT true,
  start_time text NOT NULL DEFAULT '09:00',
  end_time text NOT NULL DEFAULT '17:00',
  slot_duration_minutes integer NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;

-- Public can read availability (needed for booking form)
CREATE POLICY "Anyone can read availability"
ON public.availability FOR SELECT
USING (true);

-- No public write — edge function uses service role
CREATE TRIGGER tg_availability_updated_at
BEFORE UPDATE ON public.availability
FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Allow public read of taken slots (for booking form)
CREATE POLICY "Anyone can read taken slots"
ON public.appointments FOR SELECT
USING (true);