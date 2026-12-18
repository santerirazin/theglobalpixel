import type { Metadata } from "next";
import "./globals.css";
import "./product-home.css";
import "./motion.css";
import MotionProvider from "@/components/motion/MotionProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "The Global Pixel — Own and Trade One Million Pixels",
  description: "Own a unique coordinate in a finite digital pixel market. Explore, color, list, and track real resale activity.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><ThemeProvider><MotionProvider><PlatformExperience>{children}</PlatformExperience></MotionProvider></ThemeProvider></body>
    </html>
  );
}
