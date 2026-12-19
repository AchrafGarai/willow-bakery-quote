import type { Metadata } from "next";
import { Geist_Mono, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const sans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"] });
const heading = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Willow Bakery · Business insurance",
  description: "Get a quote and buy cover for Willow Bakery in minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${heading.variable} ${geistMono.variable} h-full`}>
      <body className="relative min-h-full">{children}</body>
    </html>
  );
}
