"use client";

import { useState } from "react";
import {
  AgentDTO,
  AgentTaskDTO,
  AGENT_STATUS_LABELS,
  PRIORITY_LABELS,
} from "@/lib/agents";

export type { AgentDTO, AgentTaskDTO };

const NEXT_ACTION: Record<string, { label: string; to: string } | null> = {
  QUEUED: { label: "An Agent übergeben", to: "DRAFT" },
  DRAFT: { label: "Freigeben", to: "APPROVED" },
  APPROVED: { label: "Erledigt", to: "DONE" },
  DONE: null,
  DISMISSED: null,
};

export default function AgentSection({
  agents,
  tasks: initial,
}: {
  agents: AgentDTO[];
  tasks: AgentTaskDTO[];
}) {
  const [tasks, setTasks] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  async function transition(id: string, status: string) {
    const res = await fetch("/api/agents/tasks/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError("Aenderung fehlgeschlagen.");
      return;
    }
    if (status === "DONE" || status === "DISMISSED") {
      setTasks(tasks.filter((t) => t.id !== id));
    } else {
      setTasks(tasks.map((t) => (t.id === id ? { ...t, status } : t)));
    }
  }

  async function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/agents/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        agentId: fd.get("agentId"),
        priority: fd.get("priority"),
        details: fd.get("details"),
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setTasks([
        ...tasks,
        {
          id: created.id,
          agentId: created.agentId,
          agentName: agents.find((a) => a.id === created.agentId)?.name ?? "",
          title: created.title,
          details: created.details ?? "",
          draft: "",
          priority: created.priority,
          status: created.status,
        },
      ]);
      setShowForm(false);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("Aufgabe konnte nicht erstellt werden.");
    }
  }

  return (
    <>
      <p style={{ color: "#8f867a", fontSize: "0.9rem", maxWidth: "640px" }}>
        Dein 2-Agenten-Team: Kompass führt den Betrieb, Flame kümmert sich um
        Kunden und Marketing. Alles mit Geld oder Kundenkontakt braucht deine
        Freigabe – ein Klick genügt.
      </p>

      <div className="grid" style={{ marginBottom: "1.5rem" }}>
        {agents.map((a) => (
          <div key={a.id} className="card">
            <h3 style={{ margin: "0 0 4px" }}>{a.name}</h3>
            <p className="cuisine" style={{ margin: "0 0 8px" }}>{a.focus}</p>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.9rem" }}>
              {a.duties.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "#8f867a" }}>
              {a.openTasks} offene Aufgabe{n(a.openTasks)}
            </p>
          </div>
        ))}
      </div>

      <h3>Aufgaben-Warteschlange</h3>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Aufgabe</th><th>Agent</th><th>Prio</th><th>Status</th><th>Aktionen</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const next = NEXT_ACTION[t.status];
            return (
              <tr key={t.id}>
                <td>
                  <strong>{t.title}</strong>
                  {t.details && <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{t.details}</div>}
                  {t.draft && (
                    <details style={{ fontSize: "0.85rem", marginTop: "4px" }}>
                      <summary style={{ cursor: "pointer" }}>Entwurf ansehen</summary>
                      <pre style={{ whiteSpace: "pre-wrap", margin: "6px 0 0" }}>{t.draft}</pre>
                    </details>
                  )}
                </td>
                <td>{t.agentName}</td>
                <td>{PRIORITY_LABELS[t.priority] ?? t.priority}</td>
                <td>{AGENT_STATUS_LABELS[t.status] ?? t.status}</td>
                <td>
                  {next && (
                    <button onClick={() => transition(t.id, next.to)}>{next.label}</button>
                  )}
                  {t.status !== "DISMISSED" && (
                    <button
                      style={{ marginLeft: "6px" }}
                      onClick={() => transition(t.id, "DISMISSED")}
                    >
                      Ablehnen
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <button style={{ marginTop: "12px" }} onClick={() => setShowForm(!showForm)}>
        {showForm ? "Abbrechen" : "Neue Aufgabe erstellen"}
      </button>

      {showForm && (
        <form onSubmit={createTask} style={{ maxWidth: "480px", marginTop: "12px" }}>
          <label>Titel *</label>
          <input name="title" required />
          <label>Agent *</label>
          <select name="agentId" required>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <label>Priorität</label>
          <select name="priority" defaultValue="NORMAL">
            <option value="LOW">Tief</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">Hoch</option>
          </select>
          <label>Details</label>
          <textarea name="details" rows={3} />
          <button type="submit">Aufgabe speichern</button>
        </form>
      )}
    </>
  );
}

function n(count: number) {
  return count === 1 ? "" : "n";
}
