"use client";

import { useEffect, useState } from "react";

type UserRow = {
  id: string;
  email: string;
  role: string;
  vendor: { name: string } | null;
};

export default function UsersAdmin() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/users")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setUsers(Array.isArray(data) ? data : []))
      .catch(() => setMessage("Benutzer konnten nicht geladen werden."));
  }, []);

  async function resetPassword(user: UserRow) {
    if (!confirm(`Neues Passwort für ${user.email} generieren und per E-Mail senden?`)) return;
    setBusy(user.id);
    setMessage("");
    const response = await fetch(`/api/admin/users/${user.id}/reset-password`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy(null);
    setMessage(response.ok
      ? `Neue Zugangsdaten wurden an ${user.email} gesendet.`
      : data.error || "Passwort konnte nicht zurückgesetzt werden.");
  }

  return (
    <section className="card" style={{ padding: 20, marginTop: 16 }}>
      <h2>Benutzerverwaltung</h2>
      <p className="muted" style={{ fontSize: 13 }}>
        Ein Admin kann für jeden Zugang ein neues, zufälliges Passwort per E-Mail auslösen.
      </p>
      {message && <p>{message}</p>}
      <table>
        <thead><tr><th>E-Mail</th><th>Rolle</th><th>Stand</th><th>Aktion</th></tr></thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.email}</td>
              <td>{user.role}</td>
              <td>{user.vendor?.name || "–"}</td>
              <td>
                <button className="btn ghost" disabled={busy === user.id} onClick={() => resetPassword(user)}>
                  {busy === user.id ? "Wird zurückgesetzt…" : "Passwort zurücksetzen"}
                </button>
              </td>
            </tr>
          ))}
          {users.length === 0 && <tr><td colSpan={4} className="muted">Keine Benutzer gefunden.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
