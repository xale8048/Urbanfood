import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function StandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vendor = await prisma.vendor.findFirst({
    where: { id, active: true },
    include: {
      menuItems: {
        where: { name: { not: null }, status: "PUBLISHED" },
        orderBy: { name: "asc" },
      },
      signatures: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!vendor) notFound();

  const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

  return (
    <>
      {/* Das URBANFOOD-Banner kommt aus dem globalen Layout. */}
      <section style={{ textAlign: "center", padding: "1rem 0 2rem" }}>
        {vendor.logoPath ? (
          <img
            src={vendor.logoPath}
            alt={vendor.name}
            style={{ width: "min(420px, 80vw)", height: "auto", margin: "0 auto 1rem", display: "block" }}
          />
        ) : (
          <div
            style={{
              width: "120px", height: "120px", borderRadius: "50%",
              background: "#2c2620", color: "#ffb347",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: "3rem", margin: "0 auto 1rem",
            }}
          >
            {vendor.name.trim().charAt(0).toUpperCase()}
          </div>
        )}
        <h1 style={{ fontSize: "2.6rem", margin: "0.2rem 0" }}>{vendor.name}</h1>
        <p className="cuisine" style={{ fontSize: "1.2rem" }}>{vendor.cuisine}</p>
        <p style={{ maxWidth: "560px", margin: "0.6rem auto", fontSize: "1.05rem" }}>
          {vendor.description}
        </p>
        {vendor.specialties && (
          <div style={{ marginTop: "0.6rem" }}>
            <span style={{ color: "#8f867a" }}>Signature: </span>
            {vendor.specialties.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (
              <span key={s} style={{
                display: "inline-block", background: "#2c2620",
                borderRadius: "6px", padding: "3px 10px", margin: "2px 4px", fontSize: "0.9rem",
              }}>{s}</span>
            ))}
          </div>
        )}
      </section>

      {vendor.signatures.length > 0 && (
        <div className="grid" style={{ marginBottom: "2rem" }}>
          {vendor.signatures.map((signature) => (
            <div className="card" key={signature.id}>
              <strong>{signature.title}</strong>
              {signature.description && (
                <p className="muted" style={{ marginBottom: 0, fontSize: "0.9rem" }}>
                  {signature.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {vendor.menuItems.length > 0 && (
        <section>
          <h2>Speisekarte</h2>
          <div className="grid">
            {vendor.menuItems.map((m) => (
              <div key={m.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {m.imagePath && (
                  <img
                    src={m.imagePath}
                    alt={m.name ?? "Produktbild"}
                    style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "8px" }}
                  />
                )}
                <div>
                  <strong style={{ fontSize: "1.05rem" }}>{m.name}</strong>
                  {m.category && <span style={{ color: "#8f867a" }}> · {m.category}</span>}
                </div>
                {m.description && (
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "#8f867a" }}>{m.description}</p>
                )}
                {m.ingredients && (
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#8f867a" }}>
                    <em>Zutaten: {m.ingredients}</em>
                  </p>
                )}
                <div style={{ fontWeight: 700, color: "#ffb347" }}>{chf(m.priceCents)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <p style={{ textAlign: "center", marginTop: "2rem" }}>
        <a className="btn" href="/">← Alle Stände</a>
      </p>
    </>
  );
}
