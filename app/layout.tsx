import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkillQuest — Gamified AI Engineering Career RPG",
  description:
    "Transform your AI Engineering and software career preparation into a structured, server-validated RPG quest.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased bg-ink text-[#edf1f5] min-h-screen">
        {children}
      </body>
    </html>
  );
}
