import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { dateKey, formatNL } from "@/lib/slots";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, LogOut, Pencil, Trash2, X, RefreshCw, Mail, Phone, Car as CarIcon } from "lucide-react";

const STORAGE_KEY = "alt_admin_pwd";

type Appointment = {
  id: string; appointment_date: string; time_slot: string;
  first_name: string; last_name: string; email: string; phone: string;
  car: string; service: string; description: string | null; status: string;
};
type Avail = { date: string; is_open: boolean; start_time: string; end_time: string; slot_duration_minutes: number };

async function call(password: string, action: string, payload?: any) {
  const { data, error } = await supabase.functions.invoke("admin", { body: { password, action, payload } });
  if (error) {
    const msg = (data as any)?.error || error.message || "Fout";
    throw new Error(msg);
  }
  return data;
}

function generateSlots(start: string, end: string, dur: number): string[] {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const out: string[] = [];
  for (let t = sh*60+sm; t + dur <= eh*60+em; t += dur) {
    out.push(`${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`);
  }
  return out;
}

export default function AdminPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pwd, setPwd] = useState<string>(() => sessionStorage.getItem(STORAGE_KEY) ?? "");
  const [authed, setAuthed] = useState(false);
  const [pwdInput, setPwdInput] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Try auto-login from stored pwd
  useEffect(() => {
    if (!open) return;
    if (pwd && !authed) {
      call(pwd, "verify").then(() => setAuthed(true)).catch(() => {
        sessionStorage.removeItem(STORAGE_KEY); setPwd(""); setAuthed(false);
      });
    }
  }, [open, pwd, authed]);

  async function login() {
    setVerifying(true);
    try {
      await call(pwdInput, "verify");
      sessionStorage.setItem(STORAGE_KEY, pwdInput);
      setPwd(pwdInput); setAuthed(true); setPwdInput("");
    } catch (e: any) { toast.error(e.message ?? "Onjuist wachtwoord"); }
    setVerifying(false);
  }

  function logout() {
    sessionStorage.removeItem(STORAGE_KEY);
    setPwd(""); setAuthed(false); onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 bg-background/95 backdrop-blur overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-[Bebas_Neue] tracking-widest">BEHEER</h1>
          <div className="flex gap-2">
            {authed && <Button variant="outline" size="sm" onClick={logout}><LogOut className="h-4 w-4 mr-1" />Uitloggen</Button>}
            <Button variant="ghost" size="sm" onClick={onClose}><X className="h-4 w-4" /></Button>
          </div>
        </div>

        {!authed ? (
          <div className="max-w-sm mx-auto mt-20 space-y-4">
            <Label>Wachtwoord</Label>
            <Input type="password" value={pwdInput} onChange={e => setPwdInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && login()} autoFocus />
            <Button className="w-full" onClick={login} disabled={verifying || !pwdInput}>
              {verifying ? "Controleren…" : "Inloggen"}
            </Button>
          </div>
        ) : (
          <AdminContent pwd={pwd} />
        )}
      </div>
    </div>
  );
}

function AdminContent({ pwd }: { pwd: string }) {
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [availMap, setAvailMap] = useState<Record<string, Avail>>({});
  const [monthCursor, setMonthCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [editingDay, setEditingDay] = useState<Date | null>(null);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<Appointment | null>(null);

  async function loadAppts() {
    try { const d = await call(pwd, "list_appointments"); setAppts(d ?? []); }
    catch (e: any) { toast.error(e.message); }
  }
  async function loadMonthAvail() {
    const y = monthCursor.getFullYear(), m = monthCursor.getMonth();
    const from = dateKey(new Date(y, m, 1));
    const to = dateKey(new Date(y, m + 1, 0));
    try {
      const d = await call(pwd, "list_availability", { from, to });
      const map: Record<string, Avail> = {};
      (d ?? []).forEach((a: Avail) => { map[a.date] = a; });
      setAvailMap(map);
    } catch (e: any) { toast.error(e.message); }
  }

  useEffect(() => { loadAppts(); }, []);
  useEffect(() => { loadMonthAvail(); }, [monthCursor]);

  // Realtime
  useEffect(() => {
    const ch = supabase.channel("admin-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => loadAppts())
      .on("postgres_changes", { event: "*", schema: "public", table: "availability" }, () => loadMonthAvail())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [monthCursor]);

  // ---- Calendar helpers ----
  const monthDays = useMemo(() => {
    const y = monthCursor.getFullYear(), m = monthCursor.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [monthCursor]);

  function dayInfo(d: Date) {
    const k = dateKey(d);
    const a = availMap[k];
    if (a) return { open: a.is_open, label: a.is_open ? `${a.start_time}–${a.end_time}` : "Gesloten" };
    const dow = d.getDay();
    const defaultOpen = dow >= 1 && dow <= 5;
    return { open: defaultOpen, label: defaultOpen ? "9:00–17:00" : "Gesloten" };
  }

  // ---- Edit dialogs ----
  function openEditAppt(a: Appointment) {
    setEditing({ ...a });
  }
  async function saveEditAppt() {
    if (!editing) return;
    try {
      await call(pwd, "update_appointment", { id: editing.id, appointment_date: editing.appointment_date, time_slot: editing.time_slot });
      toast.success("Afspraak verplaatst");
      setEditing(null); loadAppts();
    } catch (e: any) { toast.error(e.message); }
  }
  async function deleteAppt() {
    if (!confirmCancel) return;
    try {
      await call(pwd, "delete_appointment", { id: confirmCancel.id });
      toast.success("Tijdslot vrijgemaakt");
      setConfirmCancel(null); loadAppts();
    } catch (e: any) { toast.error(e.message); }
  }

  const todayK = dateKey(new Date());
  const upcoming = useMemo(() => appts.filter(a => a.appointment_date >= todayK && a.status !== "cancelled"), [appts, todayK]);

  // Editing day state
  const [edIsOpen, setEdIsOpen] = useState(true);
  const [edStart, setEdStart] = useState("09:00");
  const [edEnd, setEdEnd] = useState("17:00");
  const [edDur, setEdDur] = useState(60);

  useEffect(() => {
    if (!editingDay) return;
    const k = dateKey(editingDay);
    const a = availMap[k];
    if (a) { setEdIsOpen(a.is_open); setEdStart(a.start_time); setEdEnd(a.end_time); setEdDur(a.slot_duration_minutes); }
    else {
      const dow = editingDay.getDay();
      setEdIsOpen(dow >= 1 && dow <= 5); setEdStart("09:00"); setEdEnd("17:00"); setEdDur(60);
    }
  }, [editingDay, availMap]);

  async function saveDay() {
    if (!editingDay) return;
    try {
      await call(pwd, "upsert_availability", {
        date: dateKey(editingDay), is_open: edIsOpen,
        start_time: edStart, end_time: edEnd, slot_duration_minutes: edDur,
      });
      toast.success("Beschikbaarheid opgeslagen");
      setEditingDay(null); loadMonthAvail();
    } catch (e: any) { toast.error(e.message); }
  }

  // Slots options for editing appointment time
  const editSlotOptions = useMemo(() => {
    if (!editing) return [];
    const k = editing.appointment_date;
    const a = availMap[k];
    if (a) return a.is_open ? generateSlots(a.start_time, a.end_time, a.slot_duration_minutes) : [];
    const d = new Date(k + "T00:00:00").getDay();
    return d >= 1 && d <= 5 ? generateSlots("09:00", "17:00", 60) : [];
  }, [editing, availMap]);

  const apptsByDay = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    appts.forEach(a => { const arr = map.get(a.appointment_date) ?? []; arr.push(a); map.set(a.appointment_date, arr); });
    return map;
  }, [appts]);

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8">
      {/* Calendar */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Beschikbaarheid</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="capitalize text-sm font-medium min-w-[140px] text-center">
              {monthCursor.toLocaleDateString("nl-BE", { month: "long", year: "numeric" })}
            </span>
            <Button variant="outline" size="icon" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-1">
          {["Ma","Di","Wo","Do","Vr","Za","Zo"].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {monthDays.map((d, i) => {
            if (!d) return <div key={i} />;
            const info = dayInfo(d);
            const k = dateKey(d);
            const count = apptsByDay.get(k)?.length ?? 0;
            const isToday = k === todayK;
            return (
              <button key={i} onClick={() => setEditingDay(d)}
                className={`aspect-square rounded-md border p-1 text-left text-xs transition hover:border-primary ${
                  info.open ? "border-border bg-card" : "border-border bg-muted/30 text-muted-foreground"
                } ${isToday ? "ring-2 ring-primary" : ""}`}>
                <div className="font-semibold">{d.getDate()}</div>
                <div className="mt-0.5 text-[10px] opacity-80">{info.label}</div>
                {count > 0 && <div className="mt-0.5 text-[10px] text-primary-glow">{count} afspr.</div>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Klik op een dag om beschikbaarheid in te stellen.</p>
      </section>

      {/* Appointments */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Komende afspraken ({upcoming.length})</h2>
          <Button variant="outline" size="sm" onClick={loadAppts}><RefreshCw className="h-4 w-4" /></Button>
        </div>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground text-sm">
            Geen komende afspraken.
          </div>
        ) : (
          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            {upcoming.map(a => (
              <article key={a.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm text-primary-glow capitalize">{formatNL(new Date(a.appointment_date + "T00:00:00"))} · <span className="font-[Bebas_Neue] tracking-wider text-base">{a.time_slot}</span></div>
                    <div className="font-semibold mt-0.5">{a.first_name} {a.last_name}</div>
                    <div className="text-xs text-muted-foreground">{a.service}</div>
                  </div>
                  {a.status === "cancelled" && <Badge variant="destructive">Geannuleerd</Badge>}
                </div>
                <div className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                  <span className="flex items-center gap-1.5"><CarIcon className="h-3 w-3" />{a.car}</span>
                  <a href={`tel:${a.phone}`} className="flex items-center gap-1.5 hover:text-primary-glow"><Phone className="h-3 w-3" />{a.phone}</a>
                  <a href={`mailto:${a.email}`} className="flex items-center gap-1.5 hover:text-primary-glow col-span-2"><Mail className="h-3 w-3" />{a.email}</a>
                </div>
                {a.description && <p className="mt-2 text-xs italic text-foreground/80">"{a.description}"</p>}
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEditAppt(a)}><Pencil className="h-3 w-3 mr-1" />Verplaatsen</Button>
                  <Button size="sm" variant="destructive" onClick={() => setConfirmCancel(a)}><Trash2 className="h-3 w-3 mr-1" />Vrijmaken</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Edit day */}
      <Dialog open={!!editingDay} onOpenChange={o => !o && setEditingDay(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingDay && formatNL(editingDay)}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Open op deze dag</Label>
              <Switch checked={edIsOpen} onCheckedChange={setEdIsOpen} />
            </div>
            {edIsOpen && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Van</Label><Input type="time" value={edStart} onChange={e => setEdStart(e.target.value)} /></div>
                  <div><Label>Tot</Label><Input type="time" value={edEnd} onChange={e => setEdEnd(e.target.value)} /></div>
                </div>
                <div>
                  <Label>Duur per afspraak (minuten)</Label>
                  <Input type="number" min={15} step={15} value={edDur} onChange={e => setEdDur(parseInt(e.target.value || "60"))} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Geeft {generateSlots(edStart, edEnd, edDur).length} tijdsloten op deze dag.
                </p>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingDay(null)}>Annuleren</Button>
            <Button onClick={saveDay}>Opslaan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit appointment */}
      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Afspraak verplaatsen</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{editing.first_name} {editing.last_name} — {editing.service}</p>
              <div>
                <Label>Datum</Label>
                <Input type="date" value={editing.appointment_date}
                  onChange={e => setEditing({ ...editing, appointment_date: e.target.value })} />
              </div>
              <div>
                <Label>Tijdslot</Label>
                <Select value={editing.time_slot} onValueChange={v => setEditing({ ...editing, time_slot: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {editSlotOptions.length === 0 && <SelectItem value={editing.time_slot}>{editing.time_slot}</SelectItem>}
                    {editSlotOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Annuleren</Button>
            <Button onClick={saveEditAppt}>Opslaan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmCancel} onOpenChange={o => !o && setConfirmCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tijdslot vrijmaken?</AlertDialogTitle>
            <AlertDialogDescription>De afspraak wordt verwijderd en het tijdslot komt direct terug beschikbaar.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction onClick={deleteAppt} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Vrijmaken</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
