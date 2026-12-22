import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { isAdmin, PREFIX } from "@/lib/auth";

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { urls } = (await request.json()) as { urls: string[] };
  const valid = (urls ?? []).filter((u) => {
    try {
      const url = new URL(u);
      return url.hostname.endsWith(".blob.vercel-storage.com") && decodeURIComponent(url.pathname).startsWith("/" + PREFIX);
    } catch {
      return false;
    }
  });
  if (valid.length) await del(valid);
  return NextResponse.json({ deleted: valid.length });
}
