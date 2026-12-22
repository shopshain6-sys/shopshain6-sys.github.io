"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import { encodeName } from "@/lib/names";
import { PREFIX } from "@/lib/prefix";

type Item = { id: number; name: string; progress: number; status: "wait" | "up" | "done" | "error"; error?: string };

const CONCURRENCY = 3;

function extOf(file: File): string {
  const m = file.name.match(/\.([a-zA-Z0-9]{1,6})$/);
  if (m) return m[1].toLowerCase();
  const t = file.type.split("/")[1];
  return t ? t.replace("quicktime", "mov").replace("jpeg", "jpg") : "bin";
}

export default function Home() {
  const [guest, setGuest] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGuest(localStorage.getItem("guestName") ?? "");
  }, []);

  const doneCount = items.filter((i) => i.status === "done").length;
  const errorCount = items.filter((i) => i.status === "error").length;
  const finished = !busy && items.length > 0;

  function patch(id: number, p: Partial<Item>) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...p } : i)));
  }

  async function onFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    localStorage.setItem("guestName", guest);
    const files = Array.from(list);
    const base = Date.now();
    const folder = encodeName(guest);
    const batch: Item[] = files.map((f, i) => ({ id: base + i, name: f.name, progress: 0, status: "wait" }));
    setItems((prev) => [...batch, ...prev]);
    setBusy(true);

    let next = 0;
    async function worker() {
      while (next < files.length) {
        const idx = next++;
        const file = files[idx];
        const id = batch[idx].id;
        patch(id, { status: "up" });
        try {
          await upload(`${PREFIX}${folder}/${base}-${idx}.${extOf(file)}`, file, {
            access: "public",
            handleUploadUrl: "/api/upload",
            contentType: file.type || undefined,
            multipart: file.size > 20 * 1024 * 1024,
            onUploadProgress: ({ percentage }) => patch(id, { progress: percentage }),
          });
          patch(id, { status: "done", progress: 100 });
        } catch (e) {
          patch(id, { status: "error", error: (e as Error).message });
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <main className="wrap">
      <p className="mono">M &amp; S</p>
      <h1 className="names">מתן &amp; ספיר</h1>
      <div className="divider" />
      <p className="sub">
        צילמתם רגע יפה? נשמח שתשתפו אותנו!
        <br />
        העלו כאן את התמונות והסרטונים מהחתונה 🤍
      </p>

      <div className="card">
        <label className="label" htmlFor="guest">איך קוראים לכם? (לא חובה)</label>
        <input
          id="guest"
          className="input"
          value={guest}
          maxLength={40}
          placeholder="למשל: דנה ויוסי"
          onChange={(e) => setGuest(e.target.value)}
        />
        <div style={{ height: 16 }} />
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
        <button className="btn" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? `מעלה... ${doneCount}/${items.length}` : items.length ? "📷 להעלות עוד תמונות" : "📷 בחירת תמונות וסרטונים"}
        </button>

        {finished && errorCount === 0 && (
          <>
            <p className="thanks">תודה רבה! ❤️</p>
            <p className="sub" style={{ margin: 0 }}>{doneCount} קבצים הועלו בהצלחה</p>
          </>
        )}
        {finished && errorCount > 0 && (
          <p className="err" style={{ marginTop: 16 }}>
            {errorCount} קבצים לא הועלו. אפשר לנסות לבחור אותם שוב.
          </p>
        )}

        {items.length > 0 && (
          <ul className="list">
            {items.map((i) => (
              <li className="item" key={i.id}>
                <span className="name">{i.name}</span>
                {i.status === "done" ? (
                  <span className="ok">✓</span>
                ) : i.status === "error" ? (
                  <span className="err" title={i.error}>✕</span>
                ) : (
                  <span className="bar"><i style={{ width: `${i.progress}%` }} /></span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
