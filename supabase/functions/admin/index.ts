// Admin edge function — password-protected management
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supa = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

function bad(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
function ok(data: unknown) {
  return new Response(JSON.stringify(data ?? { ok: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return bad(405, "Method not allowed");

  let body: any;
  try { body = await req.json(); } catch { return bad(400, "Invalid JSON"); }

  const { password, action, payload } = body ?? {};
  if (!ADMIN_PASSWORD) return bad(500, "Admin password not configured");
  if (typeof password !== "string" || password !== ADMIN_PASSWORD) {
    return bad(401, "Onjuist wachtwoord");
  }

  try {
    switch (action) {
      case "verify":
        return ok({ ok: true });

      case "list_appointments": {
        const { data, error } = await supa.from("appointments")
          .select("*")
          .order("appointment_date", { ascending: true })
          .order("time_slot", { ascending: true });
        if (error) throw error;
        return ok(data);
      }

      case "update_appointment": {
        const { id, appointment_date, time_slot } = payload ?? {};
        if (!id) return bad(400, "Missing id");
        const { error } = await supa.from("appointments")
          .update({ appointment_date, time_slot, status: "confirmed" })
          .eq("id", id);
        if (error) {
          if ((error as any).code === "23505") return bad(409, "Tijdslot is al bezet");
          throw error;
        }
        return ok();
      }

      case "delete_appointment": {
        const { id } = payload ?? {};
        if (!id) return bad(400, "Missing id");
        const { error } = await supa.from("appointments").delete().eq("id", id);
        if (error) throw error;
        return ok();
      }

      case "list_availability": {
        const { from, to } = payload ?? {};
        if (!from || !to) return bad(400, "Missing range");
        const { data, error } = await supa.from("availability")
          .select("*").gte("date", from).lte("date", to);
        if (error) throw error;
        return ok(data);
      }

      case "upsert_availability": {
        const { date, is_open, start_time, end_time, slot_duration_minutes } = payload ?? {};
        if (!date) return bad(400, "Missing date");
        const { error } = await supa.from("availability").upsert({
          date, is_open, start_time, end_time, slot_duration_minutes,
        }, { onConflict: "date" });
        if (error) throw error;
        return ok();
      }

      default:
        return bad(400, "Unknown action");
    }
  } catch (e: any) {
    console.error("admin error", e);
    return bad(500, e?.message ?? "Server error");
  }
});
