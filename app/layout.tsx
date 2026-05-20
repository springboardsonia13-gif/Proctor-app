import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProctorSDK — Assessment Monitoring",
  description: "Secure AI-powered proctoring for assessments",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
