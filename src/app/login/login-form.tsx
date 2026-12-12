"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

    setLoading(false);
    if (res?.error) {
      setError("E-Mail oder Passwort stimmt nicht.");
      return;
    }
    router.push(params.get("next") ?? "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: "420px" }}>
      <label>E-Mail</label>
      <input name="email" type="email" required autoComplete="email" />
      <label>Passwort</label>
      <input name="password" type="password" required autoComplete="current-password" />
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit" disabled={loading}>{loading ? "Pruefe..." : "Einloggen"}</button>
    </form>
  );
}
