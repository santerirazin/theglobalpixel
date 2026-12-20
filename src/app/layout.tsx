import type { Metadata } from "next";
import "./wall-base.css";
import "./globals.css";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "cardwall.page — 10,000 cards on one shared wall",
  description: "Choose a numbered card, publish your image and details, and make your place on cardwall.page.",
  openGraph: {
    title: "cardwall.page — 10,000 cards on one shared wall",
    description: "Choose a numbered card, publish your image and details, and make your place on cardwall.page.",
    siteName: "cardwall.page",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><PlatformExperience>{children}</PlatformExperience></body>
    </html>
  );
}
