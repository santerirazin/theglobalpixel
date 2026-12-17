import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";

export const metadata: Metadata = {
  title: "The Global Pixel — Own and Trade One Million Pixels",
  description: "Own a unique coordinate in a finite digital pixel market. Explore, color, list, and track real resale activity.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><ThemeProvider><PlatformNavigation /><div className="platform-content">{children}</div></ThemeProvider></body>
    </html>
  );
}
