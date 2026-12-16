"use client";

import { useState } from "react";
import {
  ProjectDTO,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_ORDER,
  PROJECT_TYPE_LABELS,
} from "@/lib/agents";

export type { ProjectDTO };

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export default function ProjectSection({
  projects: initial,
}: {
  projects: ProjectDTO[];
}) {
  const [projects, setProjects] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function advance(id: string) {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    const idx = PROJECT_STATUS_ORDER.indexOf(p.status);
    const to = PROJECT_STATUS_ORDER[Math.min(idx + 1, PROJECT_STATUS_ORDER.length - 1)];
    await patch(id, { status: to });
  }

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/projects/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setError("Aenderung fehlgeschlagen.");
      return;
    }
    const updated = await res.json();
    setProjects(projects.map((p) => (p.id === id ? toDTO(updated) : p)));
  }

  async function remove(id: string) {
    if (!window.confirm("Projekt wirklich löschen?")) return;
    const res = await fetch("/api/projects/" + id, { method: "DELETE" });
    if (res.ok) setProjects(projects.filter((p) => p.id !== id));
    else setError("Löschen fehlgeschlagen.");
  }

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        type: fd.get("type"),
        budgetCents: Math.round(parseFloat(String(fd.get("budget") || "0")) * 100),
        startDate: fd.get("startDate") || null,
        endDate: fd.get("endDate") || null,
        description: fd.get("description"),
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setProjects([toDTO(created), ...projects]);
      setShowForm(false);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("Projekt konnte nicht erstellt werden.");
    }
  }

  return (
    <>
      <p style={{ color: "#8f867a", fontSize: "0.9rem", maxWidth: "640px" }}>
        Bevorstehende Vorhaben im Blick behalten – von neuen Standorten bis zu
        Kampagnen. Karten nach rechts schieben, wenn es vorangeht.
      </p>

      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <div style={{ display: "flex", gap: "12px", alignItems: "stretch", flexWrap: "wrap" }}>
        {PROJECT_STATUS_ORDER.map((status) => (
          <div key={status} style={{ flex: "1", minWidth: "180px" }}>
            <h4 style={{ margin: "0 0 8px" }}>{PROJECT_STATUS_LABELS[status]}</h4>
            {projects
              .filter((p) => p.status === status)
              .map((p) => (
                <div key={p.id} className="card" style={{ marginBottom: "8px" }}>
                  <strong>{p.name}</strong>
                  <div style={{ fontSize: "0.85rem", color: "#ffb347", margin: "2px 0" }}>
                    {PROJECT_TYPE_LABELS[p.type] ?? p.type}
                  </div>
                  {p.description && (
                    <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{p.description}</div>
                  )}
                  <div style={{ fontSize: "0.85rem", marginTop: "6px" }}>
                    {p.budgetCents > 0 && <span>{chf(p.budgetCents)}</span>}
                    {p.startDate && (
                      <span style={{ color: "#8f867a" }}>
                        {" · ab " + p.startDate}
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: "8px" }}>
                    {p.status !== "DONE" && (
                      <button onClick={() => advance(p.id)}>Weiter →</button>
                    )}
                    <button style={{ marginLeft: "6px" }} onClick={() => remove(p.id)}>
                      Löschen
                    </button>
                  </div>
                </div>
              ))}
            {status === "IDEA" && (
              <button
                style={{ width: "100%", borderStyle: "dashed", opacity: 0.8 }}
                onClick={() => setShowForm(!showForm)}
              >
                {showForm ? "Abbrechen" : "+ Neues Projekt"}
              </button>
            )}
          </div>
        ))}
      </div>

      {showForm && (
        <form onSubmit={create} style={{ maxWidth: "480px", marginTop: "16px" }}>
          <label>Projektname *</label>
          <input name="name" required />
          <label>Typ *</label>
          <select name="type" defaultValue="OTHER">
            {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <label>Budget (CHF, optional)</label>
          <input name="budget" type="number" step="0.05" min="0" />
          <label>Startdatum (optional)</label>
          <input name="startDate" type="date" />
          <label>Enddatum (optional)</label>
          <input name="endDate" type="date" />
          <label>Beschreibung</label>
          <textarea name="description" rows={3} />
          <button type="submit">Projekt speichern</button>
        </form>
      )}
    </>
  );
}

type RawProject = {
  id: string;
  name: string;
  type: string;
  status: string;
  description: string;
  budgetCents: number;
  startDate: string | null;
  endDate: string | null;
};

function toDTO(p: RawProject): ProjectDTO {
  return {
    id: p.id,
    name: p.name,
    type: p.type,
    status: p.status,
    description: p.description ?? "",
    budgetCents: p.budgetCents ?? 0,
    startDate: p.startDate
      ? new Date(p.startDate).toLocaleDateString("de-CH")
      : null,
    endDate: p.endDate ? new Date(p.endDate).toLocaleDateString("de-CH") : null,
  };
}
