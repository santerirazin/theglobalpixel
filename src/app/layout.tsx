import type { Metadata } from "next";
import "./wall-base.css";
import "./globals.css";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "Global Card Wall — 10,000 Cards. One Global Wall.",
  description: "Explore a wall of 10,000 individual digital cards.",
  openGraph: {
    title: "Global Card Wall — 10,000 Cards. One Global Wall.",
    description: "Explore a wall of 10,000 individual digital cards.",
    siteName: "Global CArd Wall",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><PlatformExperience>{children}</PlatformExperience></body>
    </html>
  );
}
