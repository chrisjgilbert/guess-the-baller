import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Guess the Baller",
  description: "A light-hearted daily football quiz — guess the player from their career stats.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        {children}
        <footer className="py-6 text-center text-xs text-pitch-700/70">
          Stats from Wikipedia · new puzzle every day
        </footer>
      </body>
    </html>
  );
}
