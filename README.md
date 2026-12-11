# Cekrekin Photobooth by Hilmy

A browser-based photobooth built with Next.js, TypeScript, Tailwind CSS, Lucide React, WebRTC, and the HTML Canvas API. Camera capture and composition happen in the browser. The optional QR download feature uses private Vercel Blob storage.

## Requirements

- Node.js 20.9 or later
- npm
- A webcam or phone camera

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Camera access works on `localhost` and on HTTPS deployments. Allow camera access when prompted.

## Build

```bash
npm run build
npm run start
```

The app is compatible with Vercel; import the project and use the default Next.js build settings. The camera and local PNG download work without storage configuration; QR downloads require the Blob setup below.

### Enable QR downloads

QR downloads require a Vercel Blob store:

1. In the Vercel project, create a **private** Blob store and connect it to this app.
2. Ensure the project has the Blob connection's `BLOB_STORE_ID` and Vercel OIDC credentials. Do not configure a static read-write token; uploads use short-lived, path-scoped signed URLs. Redeploy after connecting the store.
3. For local QR testing, connect the store to the Development environment and pull the variables with `vercel env pull`.
4. Deploy the app over HTTPS. A QR created on `localhost` only links back to that same computer; phones need a deployed, reachable URL.

When a photo session finishes, the composed PNG is uploaded to private storage to create a QR link. Uploads and download links use short-lived Vercel-signed URLs rather than a static read-write token. The QR download link expires after 24 hours, and the blob is configured for automatic one-day expiration by Vercel. QR uploads are limited to PNG files up to 10 MB. Sharing or downloading the PNG directly does not require Blob storage.

## Studio flow

1. Open **Start Photobooth**, then allow camera access.
2. Select a 1–4 photo session, a film look, and a frame.
3. Use **Fine tune** for brightness, contrast, saturation, temperature, and grain.
4. Capture each shot after its countdown. The finished composition can be re-filtered, reframed, selectively retaken, downloaded as a high-resolution PNG, or shared through the device's share sheet (such as AirDrop or a messaging app). If file sharing is unavailable, the Share button downloads the PNG instead.

Frame definitions live in `lib/photobooth.ts` (`FRAMES`). Each high-resolution strip is 1200 × 3600 pixels (2 × 6 inches at 600 DPI). The new **Cekrekin — I ♥ NY** frame uses one photo; **Cekrekin — In the Mood for Love** uses three or four. Both render photos inside pixel-heart masks and default the session to a supported photo count. The live camera preview matches the selected frame's photo-slot ratio; capture and composition use that same ratio so the photo fills its frame without an extra crop. To print two strips on one 4R sheet at 300 DPI, scale each strip to 600 × 1800 pixels. The Canvas compositor stamps the local device date when it renders a print. The website preview and copyright year also use the device's local date and refresh every minute, so they roll over automatically each day. Add a frame by defining its type and metadata, then extending the drawing styles in `drawPhotobooth`.

## Privacy

Camera streams are stopped when the studio is left or the camera is stopped. Captured images stay in page memory. QR downloads upload the final print to private Vercel Blob storage so another device can download it; the QR link expires after 24 hours, and Vercel automatically expires the stored blob. Filter, frame, and manual-adjustment preferences are stored in browser localStorage.
