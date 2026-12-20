import type { Metadata } from "next";
import "./wall-base.css";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "GLOBAL CARD WALL — 10,000 Cards. One Global Wall.",
  description: "Explore a wall of 10,000 individual digital cards.",
  openGraph: {
    title: "GLOBAL CARD WALL — 10,000 Cards. One Global Wall.",
    description: "Explore a wall of 10,000 individual digital cards.",
    url: "https://globalcardwall.com",
    siteName: "GLOBAL CARD WALL",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><PlatformExperience>{children}</PlatformExperience></body>
    </html>
  );
}
