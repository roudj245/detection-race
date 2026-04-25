import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kebch Analyzer",
  description: "Analyse visuelle de moutons algériens et de leur laine avec Gemini.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
