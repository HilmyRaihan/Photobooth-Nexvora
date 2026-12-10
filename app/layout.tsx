import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cekrekin Photobooth by Hilmy — Capture Your Moment",
  description:
    "Create your own vintage photobooth memories with Cekrekin Photobooth by Hilmy.",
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
