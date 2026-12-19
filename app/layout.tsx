import type { Metadata } from "next";
import { Doto, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const dot = Doto({ variable: "--font-doto", weight: "700", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument-serif", weight: "400", style: "italic", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Willow Bakery · Business insurance",
  description: "Get a quote and buy cover for Willow Bakery in minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} ${dot.variable} h-full`}>
      <body className="relative min-h-full">{children}</body>
    </html>
  );
}
