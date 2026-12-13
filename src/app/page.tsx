import { prisma } from "@/lib/db";
import { EXPERIENCES } from "@/lib/experiences";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  // Nur freigegebene Angebote mit einer Live-Version werden oeffentlich angezeigt
  const menuItems = await prisma.menuItem.findMany({
    where: { name: { not: null }, status: "PUBLISHED", available: true, vendor: { active: true } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const byVendor = new Map<string, typeof menuItems>();
  for (const m of menuItems) {
    const list = byVendor.get(m.vendorId) ?? [];
    list.push(m);
    byVendor.set(m.vendorId, list);
  }

  const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

  return (
    <>
      <section className="hero">
        <h1>Streetfood mit Charakter</h1>
        <p>8 Kuechen. 8 Laender. Ein Foodcourt.</p>
        <a className="btn" href="/anfrage">Catering anfragen</a>
      </section>

      <section id="erlebnisse">
        <h2>Catering ist mehr als ein Fest</h2>
        <p style={{ maxWidth: "640px" }}>
          Die meisten denken bei Catering an Hochzeiten und Bankette. URBANFOOD
          denkt weiter: Unsere Foodstands kreieren unvergessliche Erlebnisse
          direkt bei dir zuhause – vom Candlelight-Dinner unter Sternen bis zum
          Familienfest am eigenen Tisch.
        </p>
        <div className="grid">
          {EXPERIENCES.filter((e) => e.highlight).map((e) => (
            <div key={e.value} className="card highlight">
              <h3>{e.label}</h3>
              <p>{e.teaser}</p>
              <a className="btn" href={`/anfrage?erlebnis=${e.value}`}>
                Dieses Erlebnis anfragen
              </a>
            </div>
          ))}
        </div>
      </section>

      <section id="staende" className="grid">
        {vendors.map((v) => (
          <div key={v.id} className="card">
            <h2>{v.name}</h2>
            <p className="cuisine">{v.cuisine}</p>
            <p>{v.description}</p>
            {byVendor.get(v.id) && (
              <ul className="menu-list">
                {byVendor.get(v.id)!.map((m) => (
                  <li key={m.id}>
                    <span>
                      <strong>{m.name}</strong>
                      {m.category ? <em> ({m.category})</em> : null}
                      {m.description ? <small>{m.description}</small> : null}
                      {m.allergens ? <small>Allergene: {m.allergens}</small> : null}
                    </span>
                    <span className="price">{chf(m.priceCents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
