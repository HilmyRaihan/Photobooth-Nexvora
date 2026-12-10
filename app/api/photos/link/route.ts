import { get, getDownloadUrl, issueSignedToken, presignUrl } from "@vercel/blob";
import { NextResponse } from "next/server";
import {
  isPhotoPathname,
  isSameOriginRequest,
  PHOTO_LINK_LIFETIME_MS,
} from "@/lib/photo-links";

export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Permintaan tautan tidak valid." }, { status: 403 });
  }
  if (!process.env.BLOB_STORE_ID) {
    return NextResponse.json(
      { error: "Vercel Blob belum terhubung ke project. Hubungkan private Blob store dan redeploy." },
      { status: 503 },
    );
  }

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.VERCEL_OIDC_TOKEN) {
      return NextResponse.json(
        { error: "Kredensial Vercel Blob tidak tersedia. Hubungkan Blob store ke environment Production, lalu redeploy." },
        { status: 503 },
      );
    }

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
    const token = await issueSignedToken({
      pathname,
      operations: ["get"],
      validUntil: expiresAt,
    });
    const { presignedUrl } = await presignUrl(token, {
      operation: "get",
      pathname,
      access: "private",
      validUntil: expiresAt,
    });

    return NextResponse.json({ url: getDownloadUrl(presignedUrl), expiresAt });
  } catch (error) {
    console.error("Could not create temporary photo download link", error);
    return NextResponse.json(
      { error: "Vercel Blob tidak dapat membuat QR. Periksa koneksi Blob/OIDC di project lalu coba lagi." },
      { status: 503 },
    );
  }
}
