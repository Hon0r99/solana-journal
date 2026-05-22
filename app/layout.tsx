import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PostHogProvider } from "@/components/shared/posthog-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solana Trading Journal",
  description: "See your real Solana PnL. Stop guessing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <PostHogProvider />
        {children}
      </body>
    </html>
  );
}
