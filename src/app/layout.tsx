import type { Metadata, Viewport } from "next";
import { Playfair_Display, Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4B101F",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://lakshminarayanjewellers.in"
  ),
  title: {
    default: "Lakshmi Narayan Jewellers | Digital Jewellery Showroom — Kalna",
    template: "%s | Lakshmi Narayan Jewellers",
  },
  icons: {
    icon: "/images/logo-ln-v2.jpg",
    apple: "/images/logo-ln-v2.jpg",
  },
  description:
    "Jewellery for every celebration of life. Explore gold, diamond, silver, bridal, pearl and gemstone collections from Lakshmi Narayan Jewellers, Kalna-I, West Bengal.",
  keywords: [
    "Lakshmi Narayan Jewellers",
    "Kalna jewellery showroom",
    "Gold jewellery West Bengal",
    "Bridal jewellery Kalna",
    "Diamond jewellery",
    "Silver jewellery",
    "Pearl jewellery",
    "Gemstone jewellery",
  ],
  openGraph: {
    title: "Lakshmi Narayan Jewellers — Digital Jewellery Showroom",
    description:
      "From a bride's first necklace to the ring that begins a promise – gold, diamond, silver and pearl pieces crafted to be treasured for generations.",
    type: "website",
    locale: "en_IN",
    siteName: "Lakshmi Narayan Jewellers",
    images: [
      {
        url: "/images/hero-bridal.jpg",
        width: 1200,
        height: 675,
        alt: "Lakshmi Narayan Jewellers Bridal Gold Collection",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#17110F] text-[#F5EBDD] font-sans selection:bg-[#D6B45B]/30 selection:text-[#F5EBDD]">
        {children}
      </body>
    </html>
  );
}
