import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ReactQueryProvider } from "@/providers/ReactQueryProvider";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: "AzureSail Yacht Charters — Luxury Yacht Rentals",
    template: "%s | AzureSail Yacht Charters",
  },
  description:
    "Experience the world's most breathtaking coastlines aboard our fleet of premium yachts. AzureSail Yacht Charters offers bespoke sailing experiences, crewed charters, and bareboat rentals in the Mediterranean, Caribbean, and beyond.",
  keywords: [
    "yacht rental",
    "yacht charter",
    "luxury sailing",
    "boat rental",
    "crewed charter",
    "bareboat charter",
    "Mediterranean yacht",
    "Caribbean sailing",
    "AzureSail",
    "yacht vacation",
    "sailing holiday",
    "private yacht",
  ],
  authors: [{ name: "AzureSail Yacht Charters" }],
  creator: "AzureSail Yacht Charters",
  publisher: "AzureSail Yacht Charters",
  metadataBase: new URL("https://azuresail.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://azuresail.com",
    siteName: "AzureSail Yacht Charters",
    title: "AzureSail Yacht Charters — Luxury Yacht Rentals",
    description:
      "Experience the world's most breathtaking coastlines aboard our fleet of premium yachts. Bespoke sailing experiences for the discerning traveler.",
    images: [
      {
        url: "https://picsum.photos/seed/azuresail-og/1200/630",
        width: 1200,
        height: 630,
        alt: "AzureSail Yacht Charters — Luxury sailing on azure waters",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AzureSail Yacht Charters — Luxury Yacht Rentals",
    description:
      "Experience the world's most breathtaking coastlines aboard our fleet of premium yachts.",
    images: ["https://picsum.photos/seed/azuresail-twitter/1200/630"],
    creator: "@azuresail",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    other: [
      {
        rel: "mask-icon",
        url: "/safari-pinned-tab.svg",
        color: "#1a3a6e",
      },
    ],
  },
  manifest: "/site.webmanifest",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#070e1c" },
  ],
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
  },
  category: "travel",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <meta name="msapplication-TileColor" content="#1a3a6e" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('azuresail-theme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (theme === 'light' || (!theme && !prefersDark)) {
                  document.documentElement.classList.remove('dark');
                } else {
                  document.documentElement.classList.add('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        className={`${plusJakartaSans.className} min-h-screen bg-background text-foreground antialiased`}
      >
        <ReactQueryProvider>
          <div className="relative flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {children}
            </main>
            <Footer />
          </div>
        </ReactQueryProvider>
      </body>
    </html>
  );
}