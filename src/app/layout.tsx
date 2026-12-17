import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";

export const metadata: Metadata = {
  title: "The Global Pixel — A Global Marketplace for Digital Ownership",
  description: "Discover, collect and trade unique pixels in a global digital marketplace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><ThemeProvider><PlatformNavigation /><div className="platform-content">{children}</div></ThemeProvider></body>
    </html>
  );
}
