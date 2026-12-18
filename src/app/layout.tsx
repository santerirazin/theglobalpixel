import type { Metadata } from "next";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./globals.css";
import "./motion.css";
import "./finance.css";
import "./showcase.css";
import "./identity.css";
import MotionProvider from "@/components/motion/MotionProvider";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "The Global Pixel — TGP Market",
  description: "Explore TGP pricing, market activity and digital asset ownership in a demo marketplace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><MotionProvider><PlatformExperience>{children}</PlatformExperience></MotionProvider></body>
    </html>
  );
}
