import { prisma } from "@/lib/db";
import { EXPERIENCES } from "@/lib/experiences";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const menuItems = await prisma.menuItem.findMany({
    where: { name: { not: null }, status: "PUBLISHED" },
    orderBy: { name: "asc" },
  });
  const byVendor = new Map<string, typeof menuItems>();
  for (const m of menuItems) {
    const list = byVendor.get(m.vendorId) ?? [];
    list.push(m);
    byVendor.set(m.vendorId, list);
  }

  const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);
  const initials = (name: string) => name.trim().charAt(0).toUpperCase();

  return (
    <>
      {/* 1. FOODSTÄNDE – oben */}
      <section id="staende">
        <h1>Unsere 8 Foodstände</h1>
        <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
          Studierende aufgepasst: Mit gültigem Studentenausweis gibt es bei
          allen Ständen ein Dosengetränk gratis zu jedem Menü.
        </p>
        <div className="grid">
          {vendors.map((v) => (
            <a key={v.id} href={"/staenden/" + v.id} style={{ textDecoration: "none", color: "inherit" }}>
            <div className="card" style={{ height: "100%" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "40px", height: "40px", borderRadius: "50%",
                    background: "var(--border)", color: "var(--accent)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontWeight: 700, fontSize: "1.1rem", flexShrink: 0,
                  }}
                >
                  {initials(v.name)}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>{v.name}</h3>
                  <p className="cuisine" style={{ margin: 0 }}>{v.cuisine}</p>
                </div>
              </div>
              <p>{v.description}</p>
              {v.specialties && (
                <div style={{ fontSize: "0.85rem", marginBottom: "8px" }}>
                  <span style={{ color: "var(--muted)" }}>Signature: </span>
                  {v.specialties.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (
                    <span key={s} style={{
                      display: "inline-block", background: "var(--border)",
                      borderRadius: "6px", padding: "2px 8px", margin: "2px 4px 2px 0", fontSize: "0.8rem",
                    }}>{s}</span>
                  ))}
                </div>
              )}
              {byVendor.get(v.id) && byVendor.get(v.id)!.length > 0 && (
                <ul className="menu-list">
                  {byVendor.get(v.id)!.map((m) => (
                    <li key={m.id}>
                      <span><strong>{m.name}</strong></span>
                      <span className="price">{chf(m.priceCents)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <span className="btn" style={{ marginTop: "10px", fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
                mehr Details
              </span>
            </div>
            </a>
          ))}
        </div>
      </section>

      {/* 2. URBANFOOD & COFFEE */}
      <section id="coffee">
        <div className="coffee-band">
          <img
            src="/urbancoffee-logo-weiss.png"
            alt="URBANFOOD & Coffee"
            style={{ maxWidth: 360, width: "80%", height: "auto" }}
          />
          <p style={{ maxWidth: "520px", margin: "0 auto 1rem" }}>
            Backwaren, Sandwiches, Kaffee und saisonale Spezialitäten –
            vorbestellen und bequem abholen. Frisch ab 06:00 Uhr.
          </p>
          <a className="btn" href="/bestellen">Jetzt bestellen &amp; abholen</a>
          <p style={{ color: "#8f867a", fontSize: "0.9rem", margin: "10px 0 0" }}>
            Hinweis: Erst ab April 2027 verfügbar.
          </p>
        </div>
      </section>

      {/* 3. CATERING – unterer Bereich (ab Anfrage-Button) */}
      <section id="catering">
        <h2>Catering ist mehr als ein Fest</h2>
        <p style={{ maxWidth: "640px" }}>
          Die meisten denken bei Catering an Hochzeiten und Bankette. URBANFOOD
          denkt weiter: Unsere Foodstands kreieren unvergessliche Erlebnisse
          direkt bei dir zuhause – vom Candlelight-Dinner unter Sternen bis zum
          Familienfest am eigenen Tisch.
        </p>
        <a className="btn" href="/anfrage">Catering anfragen</a>
        <div className="grid" style={{ marginTop: "1.5rem" }}>
          {EXPERIENCES.filter((e) => e.highlight).map((e) => (
            <div key={e.value} className="card highlight">
              <h3>{e.label}</h3>
              <p>{e.teaser}</p>
              <a href={`/anfrage?erlebnis=${e.value}`}>Dieses Erlebnis anfragen</a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
