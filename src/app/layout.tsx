import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sanchar Saathi · Bot Studio",
  description:
    "Design, publish and run WhatsApp bots for citizen telecom services — Government of India, Department of Telecommunications.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
