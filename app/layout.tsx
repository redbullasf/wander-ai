import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WanderAI — Your AI Travel Companion",
  description: "Discover, plan, and book travel experiences with AI-powered recommendations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white dark:bg-surface-950 text-surface-900 dark:text-surface-50 antialiased">
        {children}
      </body>
    </html>
  );
}
