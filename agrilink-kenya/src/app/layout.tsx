import type { Metadata, Viewport } from "next";
import { Manrope, Inter } from "next/font/google";
import { Providers } from "./providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-manrope",
});

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "AgriLink Kenya — Better markets for Kenyan agriculture",
    template: "%s · AgriLink Kenya",
  },
  description:
    "Discover and trade agricultural produce, livestock, equipment and services with farmers, traders and buyers across Kenya.",
  openGraph: {
    title: "AgriLink Kenya — Better markets for Kenyan agriculture",
    description: "Meet the farmers, traders and buyers moving Kenya’s food forward.",
    siteName: "Agrilink Kenya",
    locale: "en_KE",
    type: "website",
  },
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
    <html lang="en" className={`app-background ${manrope.variable} ${inter.variable}`}>
      <body>
        <Providers>
          <div className="app-shell">
            <SiteHeader />
            <main className="app-main" data-app-main="true">{children}</main>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
