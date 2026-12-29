import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";

import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Seri Welfare",
    template: "%s | Seri Welfare",
  },
  description: "Village Welfare Management System",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Keeps sheet buttons above the on-screen keyboard where supported
  interactiveWidget: "resizes-content",
  themeColor: "#f6fcf9",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
