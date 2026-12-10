import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isPhotoPathname, isSameOriginRequest } from "@/lib/photo-links";

export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Permintaan unggah tidak valid." }, { status: 403 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Penyimpanan foto belum dikonfigurasi. Hubungkan Vercel Blob terlebih dahulu." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isPhotoPathname(pathname)) {
          throw new Error("Lokasi unggah foto tidak valid.");
        }
        return {
          allowedContentTypes: ["image/png"],
          maximumSizeInBytes: 10 * 1024 * 1024,
          validUntil: Date.now() + 5 * 60 * 1000,
          addRandomSuffix: true,
          ttlDays: 1,
        };
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("Could not issue temporary photo upload token", error);
    return NextResponse.json(
      { error: "Unggahan foto gagal disiapkan. Periksa konfigurasi Vercel Blob, lalu coba lagi." },
      { status: 500 },
    );
  }
}
