"use client";

import { useState } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      location.reload();
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "שגיאה");
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <p className="mono">M &amp; S</p>
      <h1 className="names">ניהול התמונות</h1>
      <div className="divider" />
      <form className="card" onSubmit={submit}>
        <label className="label" htmlFor="pw">סיסמה</label>
        <input id="pw" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        <div style={{ height: 14 }} />
        <button className="btn" disabled={busy || !password}>כניסה</button>
        {error && <p className="err">{error}</p>}
      </form>
    </main>
  );
}
