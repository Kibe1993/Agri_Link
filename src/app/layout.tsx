import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter, Newsreader, Playfair_Display, Poppins } from "next/font/google";
import { Providers } from "./providers";

import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-newsreader",
});

// Primary typography — titles/headings use Playfair, body/content uses Poppins.
// Legacy --font-newsreader / --font-inter are aliased to these in tokens.css
// so existing CSS Modules auto-propagate without per-component edits.
const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-playfair",
  weight: ["400", "600", "700"],
});

const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Agrilink Kenya — Agricultural Marketplace",
    template: "%s · Agrilink Kenya",
  },
  description:
    "Where agriculture meets opportunity. Discover agricultural products, connect with trusted sellers and find buyers across Kenya.",
  applicationName: "Agrilink Kenya",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#173F32",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${inter.variable} ${newsreader.variable} ${playfair.variable} ${poppins.variable}`}
      suppressHydrationWarning
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
