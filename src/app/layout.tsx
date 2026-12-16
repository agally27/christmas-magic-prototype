import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, Pinyon_Script } from "next/font/google";
import "./globals.css";
import { NoZoom } from "@/components/NoZoom";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Christmas Magic",
  description: "A little winter village, lit up just for you.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Locked: no pinch zoom, and no zooming in when a text field is tapped.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05071a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${pinyon.variable} ${inter.variable}`}>
      <body>
        <NoZoom />
        {children}
      </body>
    </html>
  );
}
