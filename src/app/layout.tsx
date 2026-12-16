import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Global Pixel — A Global Marketplace for Digital Ownership",
  description: "Discover, collect and trade unique pixels in a global digital marketplace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
