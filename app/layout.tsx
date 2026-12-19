import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", weight: ["400", "500", "600"], subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = IBM_Plex_Serif({ variable: "--font-plex-serif", weight: ["400", "500"], style: ["normal", "italic"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Willow Bakery · Business insurance",
  description: "Get a quote and buy cover for Willow Bakery in minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${geistMono.variable} ${serif.variable} h-full`}>
      <body className="relative min-h-full">{children}</body>
    </html>
  );
}
