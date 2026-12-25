import { prisma } from "@/lib/db";
import { PRODUCT_CATEGORIES, COFFEE_BRAND, timeSlots, earliestPickupDate } from "@/lib/coffee";
import OrderForm from "./form";

export const dynamic = "force-dynamic";

export default async function BestellenPage() {
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const grouped = PRODUCT_CATEGORIES.map((cat) => ({
    category: cat,
    items: products.filter((p) => p.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <section>
      <div className="hero" style={{ padding: "2.5rem 1rem" }}>
        <h1 style={{ margin: 0 }}>
          <img
            src="/urbancoffee-logo-weiss.png"
            alt={COFFEE_BRAND}
            style={{ maxWidth: 320, width: "70%", height: "auto" }}
          />
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>frisch, schnell. Abholbereit</p>
        <p>
          Bitte bis spätestens 15:00 Uhr bestellen – deine Bestellung ist frühestens am nächsten Tag abholbereit.
        </p>
        <p style={{
          border: "1px solid #2c2620", borderRadius: "10px",
          padding: "10px 14px", fontSize: "0.95rem",
          color: "#f2ede4", background: "#161513",
          maxWidth: "560px", margin: "1rem auto 0",
        }}>
          ℹ️ <strong>Hinweis:</strong> Erst ab April 2027 verfügbar.
        </p>
      </div>

      <OrderForm
        groups={grouped.map((g) => ({
          category: g.category,
          items: g.items.map((p) => ({
            id: p.id,
            name: p.name,
            salePriceCents: p.salePriceCents,
            unit: p.unit,
          })),
        }))}
        slots={timeSlots()}
        minDate={earliestPickupDate()}
      />
    </section>
  );
}
