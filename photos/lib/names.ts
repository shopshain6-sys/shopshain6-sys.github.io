// The guest's name is kept inside the file path, encoded so that any language is safe:
//   wedding/<base64url(name)>/<timestamp>-<n>.<ext>
export function encodeName(name: string): string {
  const bytes = new TextEncoder().encode(name.trim().slice(0, 40) || "-");
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeName(seg: string): string {
  try {
    const b64 = seg.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const name = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    return name === "-" ? "" : name;
  } catch {
    return "";
  }
}

export function guestFromPathname(pathname: string): string {
  const parts = pathname.split("/");
  return parts.length >= 3 ? decodeName(parts[1]) : "";
}
