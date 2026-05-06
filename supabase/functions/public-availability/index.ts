// Public availability + taken slots for a date
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supa = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function generateSlots(start: string, end: string, dur: number): string[] {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  const out: string[] = [];
  for (let t = startMin; t + dur <= endMin; t += dur) {
    const h = Math.floor(t / 60), m = t % 60;
    out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { date, from, to } = await req.json();

    // Range mode (calendar overview)
    if (from && to) {
      const { data: avail } = await supa.from("availability").select("*").gte("date", from).lte("date", to);
      const { data: appts } = await supa.from("appointments").select("appointment_date,time_slot").gte("appointment_date", from).lte("appointment_date", to).eq("status", "confirmed");
      return new Response(JSON.stringify({ availability: avail ?? [], booked: appts ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Single-date mode (booking form)
    if (!date) return new Response(JSON.stringify({ error: "Missing date" }), { status: 400, headers: corsHeaders });

    const { data: a } = await supa.from("availability").select("*").eq("date", date).maybeSingle();
    // Default: Mon–Fri 9–17 hourly; closed on weekends
    const dayOfWeek = new Date(date + "T00:00:00").getDay();
    const defaultOpen = dayOfWeek >= 1 && dayOfWeek <= 5;
    const config = a ?? {
      is_open: defaultOpen,
      start_time: "09:00",
      end_time: "17:00",
      slot_duration_minutes: 60,
    };

    let slots: string[] = [];
    if (config.is_open) slots = generateSlots(config.start_time, config.end_time, config.slot_duration_minutes);

    const { data: taken } = await supa.from("appointments")
      .select("time_slot").eq("appointment_date", date).eq("status", "confirmed");

    return new Response(JSON.stringify({
      is_open: config.is_open,
      slots,
      taken: (taken ?? []).map((r: any) => r.time_slot),
      slot_duration_minutes: config.slot_duration_minutes,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e?.message ?? "Error" }), { status: 500, headers: corsHeaders });
  }
});
