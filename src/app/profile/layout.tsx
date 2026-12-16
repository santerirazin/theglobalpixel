import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your profile — The Global Pixel" };

export default function ProfileLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
