import type { Metadata } from "next";
import "./globals.css";
import "./premium-ui.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import PlatformExperience from "@/components/platform/PlatformExperience";

export const metadata: Metadata = {
  title: "The Global Cards",
  description: "A digital wall of 10,000 individual cards.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><ThemeProvider><PlatformExperience>{children}</PlatformExperience></ThemeProvider></body>
    </html>
  );
}
