import { createHmac, timingSafeEqual } from "node:crypto";

const PHOTO_PATH_PATTERN = /^photos\/[A-Za-z0-9._-]+\.png$/;
export const PHOTO_LINK_LIFETIME_MS = 24 * 60 * 60 * 1000;

export function isPhotoPathname(value: unknown): value is string {
  return typeof value === "string" && PHOTO_PATH_PATTERN.test(value);
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;

  try {
    const originUrl = new URL(origin);
    const secureOrigin = originUrl.protocol === "https:";
    const localOrigin =
      originUrl.protocol === "http:" &&
      (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1");
    return originUrl.host === host && (secureOrigin || localOrigin);
  } catch {
    return false;
  }
}

export function signPhotoLink(pathname: string, expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`${pathname}:${expiresAt}`).digest("hex");
}

export function verifyPhotoLink(
  pathname: string,
  expiresAt: number,
  signature: string,
  secret: string,
): boolean {
  if (!isPhotoPathname(pathname) || !Number.isSafeInteger(expiresAt) || !/^[a-f0-9]{64}$/.test(signature)) {
    return false;
  }
  const expected = Buffer.from(signPhotoLink(pathname, expiresAt, secret), "hex");
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}
