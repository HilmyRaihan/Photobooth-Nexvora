import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { isPhotoPathname, verifyPhotoLink } from "@/lib/photo-links";

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const pathname = searchParams.get("path");
  const expiresAt = Number(searchParams.get("expires"));
  const signature = searchParams.get("signature") ?? "";
  const secret = process.env.BLOB_READ_WRITE_TOKEN;

  if (
    !secret ||
    !isPhotoPathname(pathname) ||
    !verifyPhotoLink(pathname, expiresAt, signature, secret)
  ) {
    return NextResponse.json({ error: "Tautan download tidak valid." }, { status: 403 });
  }
  if (expiresAt <= Date.now()) {
    return NextResponse.json({ error: "QR ini sudah kedaluwarsa. Minta QR baru dari photobooth." }, { status: 410 });
  }

  try {
    const blob = await get(pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200 || blob.blob.contentType !== "image/png" || !blob.stream) {
      return NextResponse.json({ error: "Foto tidak ditemukan atau sudah dihapus." }, { status: 404 });
    }

    return new Response(blob.stream, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="NEXVORA_PHOTOBOOTH.png"',
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Could not download temporary photo", error);
    return NextResponse.json({ error: "Foto gagal diunduh. Silakan coba kembali." }, { status: 500 });
  }
}
