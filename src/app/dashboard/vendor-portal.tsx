"use client";

import { useState } from "react";
import { NewsDTO, VendorTaskDTO, VendorDocumentDTO, DOCUMENT_CATEGORY_LABELS } from "@/lib/documents";
import SignaturesEditor from "@/components/signatures-editor";

export default function VendorPortal({
  news,
  tasks: initialTasks,
  documents: initialDocs,
}: {
  news: NewsDTO[];
  tasks: VendorTaskDTO[];
  documents: VendorDocumentDTO[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [docs, setDocs] = useState(initialDocs);
  const [error, setError] = useState("");

  async function completeTask(id: string) {
    const res = await fetch("/api/vendor-tasks/" + id, { method: "PATCH" });
    if (res.ok) {
      setTasks(tasks.map((t) => (t.id === id ? { ...t, status: "DONE" } : t)));
    } else {
      setError("Aufgabe konnte nicht abgeschlossen werden.");
    }
  }

  async function ackDoc(id: string) {
    const res = await fetch("/api/documents/" + id + "/ack", { method: "POST" });
    if (res.ok) {
      setDocs(
        docs.map((d) =>
          d.id === id ? { ...d, acknowledgedAt: new Date().toLocaleDateString("de-CH") } : d,
        ),
      );
    } else {
      setError("Quittierung fehlgeschlagen.");
    }
  }

  const openTasks = tasks.filter((t) => t.status === "OPEN");
  const pendingDocs = docs.filter((d) => d.requiresAck && !d.acknowledgedAt);

  return (
    <>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <h2>News</h2>
      {news.length === 0 && <p style={{ color: "#8f867a" }}>Aktuell keine News.</p>}
      <div style={{ maxHeight: 320, overflowY: "auto" }}>
        {news.map((n) => (
          <div key={n.id} className="card" style={{ marginBottom: "8px" }}>
            <strong>
              {n.pinned ? "📌 " : ""}
              {n.title}
            </strong>
            <div style={{ fontSize: "0.8rem", color: "#8f867a", margin: "2px 0 6px" }}>
              {n.publishedAt}
            </div>
            <p style={{ margin: 0, fontSize: "0.95rem" }}>{n.body}</p>
          </div>
        ))}
      </div>

      <SignaturesEditor />

      <h2 style={{ marginTop: "2rem" }}>Meine Aufgaben ({openTasks.length} offen)</h2>
      {openTasks.length === 0 && pendingDocs.length === 0 && (
        <p style={{ color: "#8f867a" }}>Alles erledigt – gute Arbeit!</p>
      )}
      {pendingDocs.map((d) => (
        <div key={"ack-" + d.id} className="card" style={{ marginBottom: "8px", borderColor: "#ffb347" }}>
          <strong>Quittieren: {d.title}</strong>
          <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>
            {DOCUMENT_CATEGORY_LABELS[d.category] ?? d.category} – bitte lesen und bestätigen.
          </div>
          <div style={{ marginTop: "8px" }}>
            <a href={"/api/documents/" + d.id + "/download"} target="_blank">Dokument ansehen</a>
            {" · "}
            <button onClick={() => ackDoc(d.id)}>Gelesen & akzeptiert</button>
          </div>
        </div>
      ))}
      {openTasks.map((t) => (
        <div key={t.id} className="card" style={{ marginBottom: "8px" }}>
          <strong>{t.title}</strong>
          {t.details && <div style={{ fontSize: "0.9rem", color: "#8f867a" }}>{t.details}</div>}
          <div style={{ fontSize: "0.85rem", marginTop: "6px" }}>
            {t.dueDate && <span style={{ color: "#ffb347" }}>Fällig: {t.dueDate}</span>}
            <button style={{ marginLeft: "10px" }} onClick={() => completeTask(t.id)}>
              Erledigt
            </button>
          </div>
        </div>
      ))}

      <h2 style={{ marginTop: "2rem" }}>Meine Dokumente</h2>
      {docs.length === 0 && <p style={{ color: "#8f867a" }}>Keine Dokumente für dich.</p>}
      <table>
        <thead>
          <tr><th>Dokument</th><th>Kategorie</th><th>Status</th></tr>
        </thead>
        <tbody>
          {docs.map((d) => (
            <tr key={d.id}>
              <td>
                <strong>{d.title}</strong>
                <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{d.fileName}</div>
              </td>
              <td>{DOCUMENT_CATEGORY_LABELS[d.category] ?? d.category}</td>
              <td>
                {d.acknowledgedAt ? (
                  <span style={{ color: "#7dd87d" }}>Quittiert am {d.acknowledgedAt}</span>
                ) : (
                  <a href={"/api/documents/" + d.id + "/download"} target="_blank">
                    {d.requiresAck ? "Lesen & quittieren" : "Ansehen"}
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
