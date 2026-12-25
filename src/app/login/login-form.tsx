"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export default function LoginForm() {
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);

    const res = await signIn("credentials", {
      email: fd.get("email"),
      password: fd.get("password"),
      redirect: false,
    });

    if (res?.error) {
      setLoading(false);
      setError("E-Mail oder Passwort stimmt nicht.");
      return;
    }

    const requested = params.get("next");
    const target = requested?.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\")
      ? requested
      : "/dashboard";

    // Volle Navigation: Die Zielseite muss mit dem neuen Session-Cookie geladen werden.
    window.location.replace(target);
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: "420px" }}>
      <label>E-Mail</label>
      <input name="email" type="email" required autoComplete="email" />
      <label>Passwort</label>
      <div style={{ position: "relative" }}>
        <input
          name="password"
          type={showPw ? "text" : "password"}
          required
          autoComplete="current-password"
        />
        <button
          type="button"
          onClick={() => setShowPw(!showPw)}
          style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer" }}
          aria-label={showPw ? "Passwort verbergen" : "Passwort anzeigen"}
          aria-pressed={showPw}
        >
          {showPw ? "🙈" : "👁️"}
        </button>
      </div>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit" disabled={loading}>{loading ? "Pruefe..." : "Einloggen"}</button>
      <p style={{ marginTop: 12 }}><a href="/passwort-vergessen">Passwort vergessen?</a></p>
    </form>
  );
}
