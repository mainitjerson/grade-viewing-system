import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Grade Viewing System",
  description: "Bulacan State University · Student Grade Viewing System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
