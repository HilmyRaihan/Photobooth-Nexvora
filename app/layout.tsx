import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexvora Photobooth — Capture Your Moment",
  description:
    "Create your own vintage photobooth memories. A camera-first photobooth experience by Nexvora.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
