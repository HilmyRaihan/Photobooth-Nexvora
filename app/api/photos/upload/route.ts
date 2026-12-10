import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isPhotoPathname, isSameOriginRequest } from "@/lib/photo-links";

export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Permintaan unggah tidak valid." }, { status: 403 });
  }
  if (!process.env.BLOB_STORE_ID || !process.env.BLOB_WEBHOOK_PUBLIC_KEY) {
    return NextResponse.json(
      { error: "Vercel Blob belum terhubung ke project. Hubungkan private Blob store dan redeploy." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const response = await handleUploadPresigned({
      body,
      request,
      webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY,
      getSignedToken: async (pathname) => {
        if (!isPhotoPathname(pathname)) {
          throw new Error("Lokasi unggah foto tidak valid.");
        }
        const validUntil = Date.now() + 5 * 60 * 1000;
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          allowedContentTypes: ["image/png"],
          maximumSizeInBytes: 10 * 1024 * 1024,
          validUntil,
        });
        return {
          token,
          urlOptions: {
            allowedContentTypes: ["image/png"],
            maximumSizeInBytes: 10 * 1024 * 1024,
            validUntil,
            addRandomSuffix: true,
            allowOverwrite: false,
            ttlDays: 1,
          },
        };
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("Could not issue temporary photo upload URL", error);
    return NextResponse.json(
      { error: "Vercel Blob tidak dapat membuat URL unggah. Periksa koneksi Blob/OIDC di project lalu coba lagi." },
      { status: 503 },
    );
  }
}
