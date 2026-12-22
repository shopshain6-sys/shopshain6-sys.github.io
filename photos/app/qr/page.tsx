"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

// A card to print and put on the tables
export default function QrPage() {
  const [qr, setQr] = useState("");
  useEffect(() => {
    QRCode.toDataURL(location.origin + "/", { width: 1200, margin: 1, color: { dark: "#6b1120", light: "#fffaf1" } }).then(setQr);
  }, []);
  return (
    <main className="wrap" style={{ paddingTop: 60 }}>
      <p className="mono">M &amp; S</p>
      <h1 className="names">מתן &amp; ספיר</h1>
      <div className="divider" />
      <p className="sub" style={{ fontSize: 20 }}>
        צלמו את הברקוד
        <br />
        ושתפו אותנו בתמונות שלכם 📸
      </p>
      {qr && <img src={qr} alt="QR" style={{ width: 300, maxWidth: "80vw", borderRadius: 16 }} />}
      <p className="sub" style={{ marginTop: 24 }}>תודה שאתם חוגגים איתנו 🤍</p>
      <style>{`@media print { body { background: #fffaf1 } }`}</style>
    </main>
  );
}
