"use client";

import { useState } from "react";

// Phase 10b/v11: Produktbild und Zutaten am Produkt speichern
async function uploadMenuImage(menuItemId: string, file: File): Promise<boolean> {
  const up = new FormData();
  up.append("file", file);
  const res = await fetch("/api/uploads", { method: "POST", body: up });
  if (!res.ok) return false;
  const { url } = await res.json();
  const patch = await fetch("/api/menu-image/" + menuItemId, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return patch.ok;
}

async function saveIngredients(menuItemId: string, ingredients: string): Promise<boolean> {
  const patch = await fetch("/api/menu-image/" + menuItemId, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients }),
  });
  return patch.ok;
}

type MenuItemDTO = {
  id: string;
  vendorName?: string;
  name: string | null;
  description: string;
  category: string;
  priceCents: number;
  status: string;
  draftName: string | null;
  draftDescription: string;
  draftCategory: string;
  draftPriceCents: number;
  ingredients: string;
  imagePath: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Wartet auf Freigabe",
  PUBLISHED: "Live",
  REJECTED: "Abgelehnt",
};

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export default function MenuManager({
  role,
  items: initial,
}: {
  role: "ADMIN" | "VENDOR";
  items: MenuItemDTO[];
}) {
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState("");

  async function createItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        description: fd.get("description"),
        category: fd.get("category"),
        priceCents: Math.round(parseFloat(String(fd.get("price") || "0")) * 100),
      }),
    });
    if (res.ok) {
      const payload = await res.json();
      const created = payload.item as MenuItemDTO;
      const img = fd.get("imageFile") as File | null;
      if (img && img.size > 0) {
        await uploadMenuImage(created.id, img);
      }
      await saveIngredients(created.id, String(fd.get("ingredients") || ""));
      setItems([created, ...items]);
      setShowNew(false);
      form.reset();
      setError("");
    } else {
      setError("Speichern fehlgeschlagen.");
    }
  }

  async function saveDraft(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("draftName") || "");
    if (!name.trim()) {
      setError("Name darf nicht leer sein.");
      return;
    }
    const description = String(fd.get("draftDescription") || "");
    const category = String(fd.get("draftCategory") || "");
    const priceCents = Math.round(parseFloat(String(fd.get("draftPrice") || "0")) * 100);
    const res = await fetch("/api/menu/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, category, priceCents }),
    });
    if (res.ok) {
      const payload = await res.json();
      const updated = payload.item as MenuItemDTO;
      const img = fd.get("imageFile") as File | null;
      if (img && img.size > 0) {
        await uploadMenuImage(id, img);
      }
      await saveIngredients(id, String(fd.get("ingredients") || ""));
      setItems(items.map((it) => (it.id === id ? updated : it)));
      setEditing(null);
      setError("");
    } else {
      setError("Speichern fehlgeschlagen.");
    }
  }

  async function transition(id: string, action: "approve" | "reject") {
    const status = action === "approve" ? "PUBLISHED" : "REJECTED";
    const res = await fetch("/api/menu/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError("Aktion fehlgeschlagen.");
      return;
    }
    const payload = await res.json();
    const updated = payload.item as MenuItemDTO;
    setItems(items.map((it) => (it.id === id ? updated : it)));
    setError("");
  }

  return (
    <>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      {role === "VENDOR" && (
        <button style={{ marginBottom: "12px" }} onClick={() => setShowNew(!showNew)}>
          {showNew ? "Abbrechen" : "Neues Angebot"}
        </button>
      )}

      {showNew && (
        <form onSubmit={createItem} style={{ maxWidth: "480px", marginBottom: "16px" }}>
          <label>Name *</label>
          <input name="name" required />
          <label>Kategorie</label>
          <input name="category" placeholder="z.B. Vegan, Scharf, Dessert" />
          <label>Beschreibung</label>
          <textarea name="description" rows={2} />
          <label>Preis (CHF)</label>
          <input name="price" type="number" step="0.05" min="0" />
          <label>Zutaten (kommagetrennt, optional – erscheint auf der Stand-Seite)</label>
          <input name="ingredients" maxLength={500} placeholder="z.B. Weizen, Sesam, Laktose" />
          <label>Produktbild (optional, JPG/PNG/WEBP, max 5 MB)</label>
          <input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" />
          <button type="submit">Speichern</button>
        </form>
      )}

      {items.length === 0 ? (
        <p style={{ color: "#8f867a" }}>Noch keine Angebote.</p>
      ) : (
        items.map((it) => (
          <div key={it.id} className="card" style={{ marginBottom: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <div>
                {role === "ADMIN" && it.vendorName && (
                  <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{it.vendorName}</div>
                )}
                <strong>{it.name ?? it.draftName}</strong>
                {it.category && <span style={{ color: "#8f867a" }}> · {it.category}</span>}
                <div style={{ fontSize: "0.9rem" }}>{chf(it.priceCents)}</div>
                {(it.description || it.draftDescription) && (
                  <p style={{ margin: "4px 0 0", color: "#8f867a", fontSize: "0.9rem" }}>
                    {it.description || it.draftDescription}
                  </p>
                )}
              </div>
              <div>{STATUS_LABELS[it.status] ?? it.status}</div>
            </div>

            {role === "VENDOR" && (
              <div style={{ marginTop: "8px" }}>
                {it.status !== "PENDING" && (
                  <button onClick={() => setEditing(editing === it.id ? null : it.id)}>
                    {editing === it.id ? "Schliessen" : "Bearbeiten"}
                  </button>
                )}
              </div>
            )}

            {role === "ADMIN" && it.status === "PENDING" && (
              <div style={{ marginTop: "8px" }}>
                <button onClick={() => transition(it.id, "approve")}>Freigeben</button>
                <button style={{ marginLeft: "6px" }} onClick={() => transition(it.id, "reject")}>
                  Ablehnen
                </button>
              </div>
            )}

            {role === "VENDOR" && editing === it.id && (
              <form onSubmit={(e) => saveDraft(it.id, e)} style={{ marginTop: "8px", maxWidth: "480px" }}>
                <label>Name *</label>
                <input name="draftName" defaultValue={it.draftName ?? it.name ?? ""} required />
                <label>Kategorie</label>
                <input name="draftCategory" defaultValue={it.draftCategory ?? it.category ?? ""} />
                <label>Beschreibung</label>
                <textarea name="draftDescription" rows={2} defaultValue={it.draftDescription ?? it.description ?? ""} />
                <label>Preis (CHF)</label>
                <input name="draftPrice" type="number" step="0.05" min="0" defaultValue={((it.draftPriceCents || it.priceCents) / 100).toFixed(2)} required />
                <label>Zutaten (kommagetrennt)</label>
                <input name="ingredients" defaultValue={it.ingredients} maxLength={500} placeholder="z.B. Weizen, Sesam, Laktose" />
                <label>Produktbild ändern (optional)</label>
                <input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" />
                <button type="submit">Speichern</button>
              </form>
            )}
          </div>
        ))
      )}
    </>
  );
}
