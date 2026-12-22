"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { guestFromPathname } from "@/lib/names";

export type Photo = { url: string; downloadUrl: string; pathname: string; size: number; uploadedAt: string };

const isVideo = (p: Photo) => /\.(mp4|mov|m4v|webm|3gp|avi|mkv|hevc)$/i.test(p.pathname);
const fileName = (p: Photo) => p.pathname.split("/").pop() ?? "file";
const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
const ZIP_PART_BYTES = 400 * 1024 * 1024;

export default function Gallery({ photos: initial, error }: { photos: Photo[]; error: string }) {
  const [photos, setPhotos] = useState(initial);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [zipMsg, setZipMsg] = useState("");
  const [qr, setQr] = useState("");
  const [showQr, setShowQr] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const o = location.origin;
    setOrigin(o);
    QRCode.toDataURL(o + "/", { width: 1024, margin: 2, color: { dark: "#6b1120", light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setQr);
  }, []);

  const guests = useMemo(() => {
    const m = new Map<string, number>();
    photos.forEach((p) => {
      const g = guestFromPathname(p.pathname) || "ללא שם";
      m.set(g, (m.get(g) ?? 0) + 1);
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [photos]);

  const shown = useMemo(
    () => (filter ? photos.filter((p) => (guestFromPathname(p.pathname) || "ללא שם") === filter) : photos),
    [photos, filter]
  );
  const totalSize = photos.reduce((s, p) => s + p.size, 0);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : Math.min(shown.length - 1, i + 1)));
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : Math.max(0, i - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shown.length]);

  function toggle(url: string) {
    setSelected((s) => {
      const n = new Set(s);
      n.has(url) ? n.delete(url) : n.add(url);
      return n;
    });
  }

  async function downloadZip(items: Photo[]) {
    if (!items.length) return;
    const JSZip = (await import("jszip")).default;
    // split into parts so the browser does not run out of memory
    const parts: Photo[][] = [[]];
    let acc = 0;
    for (const p of items) {
      if (acc + p.size > ZIP_PART_BYTES && parts[parts.length - 1].length) {
        parts.push([]);
        acc = 0;
      }
      parts[parts.length - 1].push(p);
      acc += p.size;
    }
    let done = 0;
    for (let pi = 0; pi < parts.length; pi++) {
      const zip = new JSZip();
      for (const p of parts[pi]) {
        setZipMsg(`מכין קובץ ZIP... ${++done}/${items.length}${parts.length > 1 ? ` (חלק ${pi + 1}/${parts.length})` : ""}`);
        try {
          const blob = await (await fetch(p.url)).blob();
          const g = guestFromPathname(p.pathname) || "ללא שם";
          zip.file(`${g}/${fileName(p)}`, blob);
        } catch {
          /* skip file that failed */
        }
      }
      const out = await zip.generateAsync({ type: "blob", compression: "STORE" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(out);
      a.download = `wedding-photos${parts.length > 1 ? `-${pi + 1}` : ""}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    }
    setZipMsg("");
  }

  async function removeSelected() {
    const urls = [...selected];
    if (!urls.length || !confirm(`למחוק ${urls.length} קבצים לצמיתות?`)) return;
    const res = await fetch("/api/delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ urls }),
    });
    if (res.ok) {
      setPhotos((ps) => ps.filter((p) => !selected.has(p.url)));
      setSelected(new Set());
    } else alert("המחיקה נכשלה");
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    location.reload();
  }

  const current = open !== null ? shown[open] : null;

  return (
    <main className="admin">
      <div className="admin-head">
        <div>
          <h1>התמונות מהחתונה</h1>
          <div className="stats">
            {photos.length} קבצים · {mb(totalSize)}MB · {guests.length} אורחים
          </div>
        </div>
        <div className="row">
          <button className="btn small ghost" onClick={() => setShowQr((v) => !v)}>ברקוד</button>
          <button className="btn small" disabled={!!zipMsg || !shown.length} onClick={() => downloadZip(shown)}>
            הורדת הכל ({shown.length})
          </button>
          {selected.size > 0 && (
            <>
              <button className="btn small" disabled={!!zipMsg} onClick={() => downloadZip(photos.filter((p) => selected.has(p.url)))}>
                הורדת נבחרים ({selected.size})
              </button>
              <button className="btn small ghost" onClick={removeSelected}>מחיקה</button>
              <button className="btn small ghost" onClick={() => setSelected(new Set())}>ביטול בחירה</button>
            </>
          )}
          <button className="btn small ghost" onClick={() => location.reload()}>רענון</button>
          <button className="btn small ghost" onClick={logout}>יציאה</button>
        </div>
      </div>

      {zipMsg && <p className="stats">{zipMsg}</p>}
      {error && <p className="err">שגיאה בטעינת התמונות: {error}</p>}

      {showQr && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="qr-box">
            {qr && <img src={qr} alt="QR" />}
            <div>
              <p style={{ margin: "0 0 6px" }}>הברקוד מוביל לדף ההעלאה:</p>
              <p style={{ direction: "ltr", margin: "0 0 14px", fontWeight: 500 }}>{origin}/</p>
              <div className="row">
                <a className="btn small" href={qr} download="wedding-qr.png">הורדת הברקוד (PNG)</a>
                <a className="btn small ghost" href="/qr" target="_blank">דף להדפסה</a>
              </div>
            </div>
          </div>
        </div>
      )}

      {guests.length > 1 && (
        <div className="row" style={{ justifyContent: "flex-start", marginBottom: 14 }}>
          <button className={`btn small ${filter ? "ghost" : ""}`} onClick={() => setFilter("")}>כולם</button>
          {guests.map(([g, n]) => (
            <button key={g} className={`btn small ${filter === g ? "" : "ghost"}`} onClick={() => setFilter(g)}>
              {g} ({n})
            </button>
          ))}
        </div>
      )}

      {!shown.length && !error && <p className="empty">עוד לא הועלו תמונות</p>}

      <div className="grid">
        {shown.map((p, i) => (
          <div key={p.url} className={`tile ${selected.has(p.url) ? "sel" : ""}`}>
            {isVideo(p) ? (
              <video src={p.url + "#t=0.5"} preload="metadata" muted playsInline onClick={() => setOpen(i)} />
            ) : (
              <img src={p.url} alt="" loading="lazy" onClick={() => setOpen(i)} />
            )}
            {isVideo(p) && <span className="vid">▶ וידאו</span>}
            <button className="check" onClick={() => toggle(p.url)} aria-label="בחירה">
              {selected.has(p.url) ? "✓" : ""}
            </button>
            <span className="who">{guestFromPathname(p.pathname)}</span>
          </div>
        ))}
      </div>

      {current && (
        <div className="lightbox" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="bar-top">
            <span>
              {guestFromPathname(current.pathname) || "ללא שם"} · {new Date(current.uploadedAt).toLocaleString("he-IL")}
            </span>
            <button className="btn small ghost" style={{ color: "#fff", borderColor: "#fff" }} onClick={() => setOpen(null)}>✕</button>
          </div>
          {isVideo(current) ? (
            <video key={current.url} src={current.url} controls autoPlay playsInline />
          ) : (
            <img src={current.url} alt="" />
          )}
          {open! > 0 && <button className="nav" style={{ right: 10 }} onClick={() => setOpen(open! - 1)}>›</button>}
          {open! < shown.length - 1 && <button className="nav" style={{ left: 10 }} onClick={() => setOpen(open! + 1)}>‹</button>}
          <div className="bar-bottom">
            <a className="btn small" href={current.downloadUrl}>הורדה</a>
          </div>
        </div>
      )}
    </main>
  );
}
