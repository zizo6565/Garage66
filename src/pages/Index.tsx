import { useState } from "react";
import BookingForm from "@/components/BookingForm";
import AdminPanel from "@/components/AdminPanel";
import { Button } from "@/components/ui/button";

export default function Index() {
  const [adminOpen, setAdminOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-border bg-background/85 px-[5vw] py-4 backdrop-blur">
        <a href="#home" className="text-2xl tracking-widest font-[Bebas_Neue]">
          ALT <span className="text-primary-glow">MOTORSERVICE</span>
        </a>
        <ul className="hidden md:flex gap-8 text-sm">
          <li><a href="#about" className="text-muted-foreground hover:text-foreground">Over ons</a></li>
          <li><a href="#services" className="text-muted-foreground hover:text-foreground">Diensten</a></li>
          <li><a href="#afspraak" className="text-muted-foreground hover:text-foreground">Afspraak</a></li>
          <li><a href="#contact" className="text-muted-foreground hover:text-foreground">Contact</a></li>
        </ul>
        <a href="#afspraak" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition">Boek nu</a>
      </nav>

      {/* Hero */}
      <section id="home" className="relative flex min-h-screen flex-col justify-center overflow-hidden px-[5vw] pt-32 pb-20">
        <div className="absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-primary-glow">
            ● BMW Specialist Lokeren
          </span>
          <h1 className="mt-6 text-[clamp(3.5rem,9vw,7rem)] leading-[0.95] font-[Bebas_Neue]">
            UW BMW <br />IN <span className="text-primary-glow">VERTROUWDE</span> HANDEN
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Van diagnose tot grondige herstelling — gespecialiseerde service voor BMW en alle automerken.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#afspraak"><Button size="lg" className="shadow-[var(--shadow-glow)]">Online afspraak maken</Button></a>
            <a href="#services"><Button size="lg" variant="outline">Bekijk diensten</Button></a>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="border-y border-border bg-muted/30 px-[5vw] py-24">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-primary-glow">Over ALT Motorservice</div>
            <h2 className="mt-3 text-5xl">UW SPECIALIST IN LOKEREN</h2>
            <div className="mt-4 h-1 w-12 rounded bg-primary" />
            <p className="mt-6 text-foreground/80 leading-relaxed">
              Bij ALT Motorservice combineren we jarenlange ervaring met passie voor de wagen.
              Mo en zijn team verzorgen uw BMW (én elk ander merk) met de zorg en kennis die het verdient.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["BMW", "Audi", "Mercedes", "Volkswagen", "Volvo", "Andere"].map(b => (
                <span key={b} className={`rounded-md border border-border px-3 py-1 text-sm ${b === "BMW" ? "bg-primary/10 border-primary text-primary-glow font-semibold" : "text-foreground/80"}`}>{b}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: "🔧", title: "Vakwerk", text: "Jaren ervaring, professionele diagnose-apparatuur." },
              { icon: "🛡️", title: "Garantie", text: "Op alle uitgevoerde herstellingen en onderdelen." },
              { icon: "💰", title: "Eerlijke prijs", text: "Transparante offerte vóór elke herstelling." },
              { icon: "⏱️", title: "Snelle service", text: "Online boeken & meestal binnen de week geholpen." },
            ].map(c => (
              <div key={c.title} className="rounded-2xl border border-border bg-card p-6">
                <div className="text-3xl">{c.icon}</div>
                <h3 className="mt-3 text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="px-[5vw] py-24">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-xs font-bold uppercase tracking-widest text-primary-glow">Onze diensten</div>
          <h2 className="mt-3 text-5xl">WAT WIJ VOOR U DOEN</h2>
          <div className="mx-auto mt-4 h-1 w-12 rounded bg-primary" />
          <p className="mt-4 text-muted-foreground">Van snelle diagnose tot grondige herstelling.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { badge: "⭐ Specialiteit", icon: "🔵", title: "BMW Diagnose & Herstelling", text: "Foutcodes uitlezen, motor, transmissie, ophanging — volledig beheerd." },
            { icon: "🔧", title: "Periodiek Onderhoud", text: "Olieverversing, remmen, filters, banden, koppeling." },
            { icon: "⚡", title: "Elektrische Problemen", text: "Boordcomputer, verlichting, sensoren en meer." },
            { icon: "⚙️", title: "Algemene Mechaniek", text: "Motor, tandriemen, uitlaat, schokbrekers — voor alle merken." },
            { icon: "🛞", title: "Remmen & Veiligheid", text: "Remblokken, schijven en ABS-systemen." },
            { icon: "💻", title: "Computerdiagnose", text: "Professionele uitlezing voor elk automerk." },
          ].map(s => (
            <div key={s.title} className="group rounded-xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary hover:shadow-[0_8px_40px_hsl(0_100%_40%/0.15)]">
              {s.badge && <div className="mb-2 inline-block rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-glow">{s.badge}</div>}
              <div className="text-3xl">{s.icon}</div>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Booking */}
      <section id="afspraak" className="border-y border-border bg-muted/30 px-[5vw] py-24">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-xs font-bold uppercase tracking-widest text-primary-glow">Online boeken</div>
          <h2 className="mt-3 text-5xl">AFSPRAAK MAKEN</h2>
          <div className="mx-auto mt-4 h-1 w-12 rounded bg-primary" />
          <p className="mt-4 text-muted-foreground">Kies een beschikbare dag en tijdslot. We bevestigen uw afspraak.</p>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h3 className="text-lg font-semibold">Openingsuren</h3>
            <p className="mt-1 text-sm text-muted-foreground">Online afspraken: maandag t/m vrijdag, 9:00 – 17:00.</p>
            <table className="mt-4 w-full text-sm">
              <tbody>
                {["Maandag","Dinsdag","Woensdag","Donderdag","Vrijdag"].map(d => (
                  <tr key={d} className="border-b border-border/60"><td className="py-2 text-muted-foreground">{d}</td><td className="py-2 text-right text-primary-glow">9:00 – 17:00</td></tr>
                ))}
                {["Zaterdag","Zondag"].map(d => (
                  <tr key={d} className="border-b border-border/60"><td className="py-2 text-muted-foreground">{d}</td><td className="py-2 text-right">Gesloten</td></tr>
                ))}
              </tbody>
            </table>
            <h3 className="mt-8 text-lg font-semibold">Contactgegevens</h3>
            <p className="mt-2 text-sm">📍 Kapellestraat 1, 9160 Lokeren</p>
            <p className="text-sm">📞 <a className="text-primary-glow" href="tel:+32483719443">+32 483 71 94 43</a></p>
            <p className="text-sm">✉️ <a className="text-primary-glow" href="mailto:mo.altunji@gmail.com">mo.altunji@gmail.com</a></p>
          </div>
          <BookingForm />
        </div>
      </section>

      {/* Contact / footer */}
      <footer id="contact" className="bg-background px-[5vw] py-10 border-t border-border">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="font-[Bebas_Neue] tracking-widest text-lg">ALT <span className="text-primary-glow">MOTORSERVICE</span></div>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} ALT Motorservice — Lokeren</p>
        </div>
      </footer>

      {/* Discreet beheer-knopje, vast rechtsonder op het scherm */}
      <button
        onClick={() => setAdminOpen(true)}
        aria-label="Beheer"
        title="Beheer"
        className="fixed bottom-4 right-4 z-40 h-8 w-8 rounded-full border border-primary/40 bg-background/70 text-primary-glow text-xs font-bold shadow hover:bg-primary hover:text-primary-foreground transition flex items-center justify-center backdrop-blur"
      >
        ●
      </button>

      <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

