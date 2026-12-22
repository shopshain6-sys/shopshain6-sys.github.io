import { list } from "@vercel/blob";
import { isAdmin, PREFIX } from "@/lib/auth";
import Gallery, { type Photo } from "./Gallery";
import Login from "./Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "ניהול תמונות · מתן & ספיר" };

async function allBlobs(): Promise<Photo[]> {
  const out: Photo[] = [];
  let cursor: string | undefined;
  do {
    const res = await list({ prefix: PREFIX, limit: 1000, cursor });
    for (const b of res.blobs) {
      out.push({
        url: b.url,
        downloadUrl: b.downloadUrl,
        pathname: b.pathname,
        size: b.size,
        uploadedAt: new Date(b.uploadedAt).toISOString(),
      });
    }
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor);
  out.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  return out;
}

export default async function AdminPage() {
  if (!(await isAdmin())) return <Login />;
  let photos: Photo[] = [];
  let error = "";
  try {
    photos = await allBlobs();
  } catch (e) {
    error = (e as Error).message;
  }
  return <Gallery photos={photos} error={error} />;
}
