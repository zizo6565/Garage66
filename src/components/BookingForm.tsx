import { useEffect, useMemo, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { dateKey, formatNL } from "@/lib/slots";
import { toast } from "sonner";
import { CalendarIcon, CheckCircle2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { z } from "zod";

const SERVICES = [
  "BMW Diagnose & Herstelling",
  "Periodiek Onderhoud",
  "Elektrische Problemen",
  "Remmen & Veiligheid",
  "Algemene Mechaniek",
  "Computerdiagnose",
  "Andere",
];

const schema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(6).max(40),
  car: z.string().trim().min(1).max(120),
  service: z.string().min(1),
  description: z.string().max(1000),
});

type Avail = { is_open: boolean; slots: string[]; taken: string[] };

export default function BookingForm() {
  const [date, setDate] = useState<Date | undefined>();
  const [avail, setAvail] = useState<Avail>({ is_open: true, slots: [], taken: [] });
  const [slot, setSlot] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "", car: "", service: "", description: "",
  });

  const dateK = useMemo(() => (date ? dateKey(date) : null), [date]);

  async function loadAvail(d: string) {
    setLoadingSlots(true);
    const { data, error } = await supabase.functions.invoke("public-availability", { body: { date: d } });
    if (error) toast.error("Kon beschikbaarheid niet laden");
    else setAvail(data as Avail);
    setLoadingSlots(false);
  }

  useEffect(() => {
    if (!dateK) return;
    setSlot(null);
    loadAvail(dateK);
  }, [dateK]);

  // Realtime: refresh when bookings change
  useEffect(() => {
    if (!dateK) return;
    const ch = supabase
      .channel("appts-public-" + dateK)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => loadAvail(dateK))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [dateK]);

  async function submit() {
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error("Vul alle verplichte velden correct in"); return; }
    if (!date || !slot) { toast.error("Kies een datum en tijdslot"); return; }
    setSubmitting(true);
    const d = parsed.data;
    const { error } = await supabase.from("appointments").insert({
      first_name: d.first_name, last_name: d.last_name, email: d.email,
      phone: d.phone, car: d.car, service: d.service,
      description: d.description || null,
      appointment_date: dateKey(date), time_slot: slot,
    });
    setSubmitting(false);
    if (error) {
      if (error.code === "23505") {
        toast.error("Dit tijdslot is net geboekt door iemand anders.");
        loadAvail(dateKey(date)); setSlot(null);
      } else toast.error("Er ging iets mis. Probeer opnieuw.");
      return;
    }

    try {
      const ej: any = (window as any).emailjs;
      if (ej && ej.send) {
        ej.init("gjzeRC0EuimUzT2tH");
        await ej.send("service_prxqk52", "template_djjshs9", {
          from_name: `${form.first_name} ${form.last_name}`,
          from_email: form.email, phone: form.phone, car: form.car, service: form.service,
          date: formatNL(date), timeslot: slot,
          message: form.description || "Geen extra beschrijving.",
          to_email: "ziad.altunji@gmail.com",
        });
        await ej.send("service_prxqk52", "template_05ep5m8", {
          from_name: `${form.first_name} ${form.last_name}`,
          from_email: form.email, phone: form.phone, car: form.car, service: form.service,
          date: formatNL(date), timeslot: slot,
          message: "Uw afspraak bij ALT Motorservice is ontvangen.",
          to_email: form.email,
        });
      }
    } catch { /* mailen mag falen */ }

    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-primary-glow" />
        <h3 className="text-2xl font-semibold">Afspraak bevestigd!</h3>
        <p className="mt-3 text-muted-foreground">
          Uw afspraak op <span className="text-foreground font-medium">{date && formatNL(date)}</span> om{" "}
          <span className="text-foreground font-medium">{slot}</span> is geregistreerd.
        </p>
        <Button className="mt-6" onClick={() => { setDone(false); setDate(undefined); setSlot(null); setForm({ first_name:"",last_name:"",email:"",phone:"",car:"",service:"",description:""});}}>Nieuwe afspraak</Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 md:p-8 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Voornaam *"><Input value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} placeholder="Jan" /></Field>
        <Field label="Achternaam *"><Input value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} placeholder="Jansen" /></Field>
        <Field label="E-mail *"><Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="jan@email.com" /></Field>
        <Field label="Telefoon *"><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+32 4xx xx xx xx" /></Field>
        <Field label="Merk & Model *"><Input value={form.car} onChange={e => setForm({...form, car: e.target.value})} placeholder="BMW 3 Reeks 2019" /></Field>
        <Field label="Dienst *">
          <Select value={form.service} onValueChange={v => setForm({...form, service: v})}>
            <SelectTrigger><SelectValue placeholder="Kies een dienst" /></SelectTrigger>
            <SelectContent>{SERVICES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="md:col-span-2">
          <Label className="text-xs uppercase tracking-wider text-foreground/80">Datum *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="mt-1.5 w-full justify-start font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? formatNL(date) : "Kies een datum"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(d) => { const t = new Date(); t.setHours(0,0,0,0); return d < t; }}
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="md:col-span-2">
          <Label className="text-xs uppercase tracking-wider text-foreground/80">Tijdslot *</Label>
          {!date ? (
            <p className="mt-2 text-sm italic text-muted-foreground">Kies eerst een datum hierboven.</p>
          ) : loadingSlots ? (
            <p className="mt-2 text-sm text-muted-foreground">Beschikbaarheid laden…</p>
          ) : !avail.is_open || avail.slots.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Op deze dag zijn geen afspraken mogelijk.</p>
          ) : (
            <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2">
              {avail.slots.map(s => {
                const isTaken = avail.taken.includes(s);
                const selected = slot === s;
                return (
                  <button
                    key={s} type="button" disabled={isTaken} onClick={() => setSlot(s)}
                    className={`rounded-md border px-2 py-2 text-sm font-medium transition ${
                      isTaken ? "border-border bg-muted/40 text-muted-foreground line-through cursor-not-allowed"
                      : selected ? "border-primary-glow bg-primary text-primary-foreground shadow-[var(--shadow-glow)]"
                      : "border-border bg-input hover:border-primary"
                    }`}
                  >{s}</button>
                );
              })}
            </div>
          )}
        </div>
        <div className="md:col-span-2">
          <Field label="Beschrijving (optioneel)">
            <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Beschrijf kort het probleem of de gewenste dienst…" />
          </Field>
        </div>
      </div>
      <Button onClick={submit} disabled={submitting} className="w-full" size="lg">
        {submitting ? "Verzenden…" : "📨 Afspraak bevestigen"}
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-foreground/80">{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
