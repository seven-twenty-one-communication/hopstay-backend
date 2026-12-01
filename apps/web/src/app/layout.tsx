import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Indian Travelgo | Stay. Explore. Ride.",
    template: "%s | Indian Travelgo",
  },
  description:
    "Discover stays, commercial rides, and curated local places across India.",
  applicationName: "Indian Travelgo",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
