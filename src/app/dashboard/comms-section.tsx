"use client";

import { useState } from "react";
import {
  AdminDocumentDTO,
  DOCUMENT_CATEGORY_LABELS,
  NewsDTO,
} from "@/lib/documents";

export type { AdminDocumentDTO };

export default function CommsSection({
  documents: initial,
  vendors,
  news: initialNews,
}: {
  documents: AdminDocumentDTO[];
  vendors: { id: string; name: string }[];
  news: NewsDTO[];
}) {
  const [documents, setDocuments] = useState(initial);
  const [news, setNews] = useState(initialNews);
  const [showUpload, setShowUpload] = useState(false);
  const [showNews, setShowNews] = useState(false);
  const [showTask, setShowTask] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");

  function toggleVendor(id: string) {
    setSelected(
      selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id],
    );
  }

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file") as File | null;
    if (!file || file.size === 0) {
      setError("Bitte eine Datei waehlen (PDF empfohlen).");
      return;
    }
    const payload = new FormData();
    payload.append("file", file);
    payload.append("title", String(fd.get("title")));
    payload.append("category", String(fd.get("category")));
    payload.append("description", String(fd.get("description") ?? ""));
    payload.append("validUntil", String(fd.get("validUntil") ?? ""));
    payload.append("requiresAck", fd.get("requiresAck") ? "1" : "0");
    payload.append("vendorIds", JSON.stringify(selected));
    const res = await fetch("/api/documents", { method: "POST", body: payload });
    if (res.ok) {
      const created = await res.json();
      setDocuments([
        {
          id: created.id,
          title: created.title,
          category: created.category,
          description: created.description,
          fileName: created.fileName,
          validUntil: created.validUntil
            ? new Date(created.validUntil).toLocaleDateString("de-CH")
            : null,
          requiresAck: created.requiresAck,
          recipients: created.recipients ?? [],
          totalRecipients: created.recipients?.length ?? 0,
          acked: 0,
        },
        ...documents,
      ]);
      setShowUpload(false);
      setSelected([]);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("Upload fehlgeschlagen.");
    }
  }

  async function resend(id: string) {
    await fetch("/api/documents/" + id + "/send", { method: "POST" });
  }

  async function remove(id: string) {
    if (!window.confirm("Dokument wirklich löschen?")) return;
    const res = await fetch("/api/documents/" + id, { method: "DELETE" });
    if (res.ok) setDocuments(documents.filter((d) => d.id !== id));
    else setError("Löschen fehlgeschlagen.");
  }

  async function postNews(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        body: fd.get("body"),
        pinned: Boolean(fd.get("pinned")),
      }),
    });
    if (res.ok) {
      const refreshed = await fetch("/api/news", { cache: "no-store" });
      if (refreshed.ok) {
        const items = await refreshed.json();
        setNews(items.map((n: any) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          pinned: n.pinned,
          publishedAt: new Date(n.publishedAt).toLocaleDateString("de-CH"),
        })));
      }
      setShowNews(false);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("News konnte nicht veroeffentlicht werden.");
    }
  }

  async function assignTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/vendor-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vendorId: fd.get("vendorId"),
        title: fd.get("title"),
        details: fd.get("details"),
        dueDate: fd.get("dueDate") || null,
      }),
    });
    if (res.ok) {
      setShowTask(false);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("Aufgabe konnte nicht zugewiesen werden.");
    }
  }

  return (
    <>
      <p style={{ color: "#8f867a", fontSize: "0.9rem", maxWidth: "640px" }}>
        Verträge, Erweiterungen und Mitteilungen zentral hochladen – die Stände
        werden per E-Mail informiert und quittieren im Portal. Du siehst, wer
        was bestätigt hat.
      </p>

      <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
        <button onClick={() => setShowUpload(!showUpload)}>
          {showUpload ? "Abbrechen" : "Dokument hochladen"}
        </button>
        <button onClick={() => setShowNews(!showNews)}>
          {showNews ? "Abbrechen" : "News veröffentlichen"}
        </button>
        <button onClick={() => setShowTask(!showTask)}>
          {showTask ? "Abbrechen" : "Aufgabe zuweisen"}
        </button>
      </div>

      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      {showUpload && (
        <form onSubmit={upload} style={{ maxWidth: "560px", marginBottom: "16px" }}>
          <label>Datei * (PDF empfohlen)</label>
          <input name="file" type="file" required />
          <label>Titel *</label>
          <input name="title" required />
          <label>Kategorie</label>
          <select name="category" defaultValue="SONSTIGES">
            {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <label>Beschreibung</label>
          <textarea name="description" rows={2} />
          <label>Gültig bis (optional, z.B. Vertragsende)</label>
          <input name="validUntil" type="date" />
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input name="requiresAck" type="checkbox" />
            Empfaenger müssen „gelesen & akzeptiert" quittieren
          </label>
          <label>Empfänger *</label>
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input
              type="checkbox"
              checked={selected.length === vendors.length}
              onChange={(e) =>
                setSelected(e.target.checked ? vendors.map((v) => v.id) : [])
              }
            />
            Alle Stände
          </label>
          {vendors.map((v) => (
            <label key={v.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="checkbox"
                checked={selected.includes(v.id)}
                onChange={() => toggleVendor(v.id)}
              />
              {v.name}
            </label>
          ))}
          <button type="submit" disabled={selected.length === 0}>
            Hochladen & an {selected.length} Stände senden
          </button>
        </form>
      )}

      {showNews && (
        <form onSubmit={postNews} style={{ maxWidth: "480px", marginBottom: "16px" }}>
          <label>Titel *</label>
          <input name="title" required />
          <label>Text *</label>
          <textarea name="body" rows={4} required />
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input name="pinned" type="checkbox" />
            Angeheftet (oben anzeigen)
          </label>
          <button type="submit">News veröffentlichen</button>
        </form>
      )}

      {showTask && (
        <form onSubmit={assignTask} style={{ maxWidth: "480px", marginBottom: "16px" }}>
          <label>Stand *</label>
          <select name="vendorId" required>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          <label>Aufgabe *</label>
          <input name="title" required />
          <label>Details</label>
          <textarea name="details" rows={2} />
          <label>Fällig am (optional)</label>
          <input name="dueDate" type="date" />
          <button type="submit">Aufgabe zuweisen</button>
        </form>
      )}

      <h3>News ({news.length}/10)</h3>
      {news.length === 0 && <p style={{ color: "#8f867a" }}>Noch keine News.</p>}
      <div style={{ maxHeight: 320, overflowY: "auto", marginBottom: "24px" }}>
        {news.map((n) => (
          <div key={n.id} className="card" style={{ marginBottom: "8px" }}>
            <strong>{n.pinned ? "📌 " : ""}{n.title}</strong>
            <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>{n.publishedAt}</div>
            <p style={{ marginBottom: 0 }}>{n.body}</p>
          </div>
        ))}
      </div>

      <h3>Hochgeladene Dokumente</h3>
      {documents.length === 0 && <p style={{ color: "#8f867a" }}>Noch keine Dokumente.</p>}
      <table>
        <thead>
          <tr>
            <th>Dokument</th><th>Kategorie</th><th>Gültig bis</th>
            <th>Quittierung</th><th>Aktionen</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => (
            <tr key={d.id}>
              <td>
                <strong>{d.title}</strong>
                <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{d.fileName}</div>
              </td>
              <td>{DOCUMENT_CATEGORY_LABELS[d.category] ?? d.category}</td>
              <td>{d.validUntil ?? "-"}</td>
              <td>
                {d.acked} / {d.totalRecipients} bestätigt
                {d.requiresAck && d.acked < d.totalRecipients && (
                  <div style={{ fontSize: "0.8rem", color: "#ffb347" }}>ausstehend</div>
                )}
              </td>
              <td>
                <a href={"/api/documents/" + d.id + "/download"} target="_blank">Ansehen</a>
                {" · "}
                <a href="#" onClick={(e) => { e.preventDefault(); resend(d.id); }}>E-Mail erneut senden</a>
                {" · "}
                <a href="#" onClick={(e) => { e.preventDefault(); remove(d.id); }}>Löschen</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
