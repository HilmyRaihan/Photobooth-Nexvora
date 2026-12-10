import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { isPhotoPathname, isSameOriginRequest, PHOTO_LINK_LIFETIME_MS, signPhotoLink } from "@/lib/photo-links";

export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Permintaan tautan tidak valid." }, { status: 403 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Penyimpanan foto belum dikonfigurasi." }, { status: 503 });
  }

  try {
    const payload: unknown = await request.json();
    const pathname =
      typeof payload === "object" && payload !== null && "pathname" in payload
        ? payload.pathname
        : null;
    if (!isPhotoPathname(pathname)) {
      return NextResponse.json({ error: "Foto yang diunggah tidak valid." }, { status: 400 });
    }

    const blob = await get(pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200 || blob.blob.contentType !== "image/png") {
      return NextResponse.json({ error: "Foto tidak ditemukan di penyimpanan." }, { status: 404 });
    }

    const expiresAt = Date.now() + PHOTO_LINK_LIFETIME_MS;
    const signature = signPhotoLink(pathname, expiresAt, process.env.BLOB_READ_WRITE_TOKEN);
    const downloadUrl = new URL("/api/photos/download", request.url);
    downloadUrl.searchParams.set("path", pathname);
    downloadUrl.searchParams.set("expires", String(expiresAt));
    downloadUrl.searchParams.set("signature", signature);

    return NextResponse.json({ url: downloadUrl.toString(), expiresAt });
  } catch (error) {
    console.error("Could not create temporary photo download link", error);
    return NextResponse.json({ error: "QR download gagal dibuat. Silakan coba kembali." }, { status: 500 });
  }
}
