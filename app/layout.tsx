import type { Metadata } from "next";
import { Source_Sans_3, Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./typography.css";
import { SiteFooter } from "@/components/SiteFooter";
import { GA4 } from "@/components/GA4";
import { SiteHeader } from "@/components/SiteHeader";
import { siteConfig } from "@/config/site.config";
// Cloudflare Web Analytics: 在 CF Dashboard > Web Analytics 获取 token
// 或直接在 CF 控制台注入脚本，无需代码改动

const inter = Source_Sans_3({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// 标题字体 - Newsreader
const display = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
});

// 等宽字体 - 用于数据显示和代码
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

// SEO 关键词：自动由分类派生，无需手写
const keywords = [
  siteConfig.name.toLowerCase(),
  ...siteConfig.categories.map((c) => c.name.toLowerCase()),
  'reviews',
  'buying guide',
  'comparison',
];

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords,
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,

  // Open Graph / Facebook
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },

  // Twitter
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: ['/og-image.png'],
  },

  // Icons
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },

  // Manifest
  manifest: '/manifest.json',

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Verification（TODO: 部署后填入搜索引擎站长验证码）
  verification: {
    // google: 'your-google-verification-code',
    // yandex: 'your-yandex-verification-code',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-US"
      className={`${inter.variable} ${display.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-brand-bg">
        <GA4 gaId="G-1WHJ5841G2" />
        <SiteHeader site={siteConfig} />
        <main className="flex-1">{children}</main>
        <SiteFooter site={siteConfig} />
      </body>
    </html>
  );
}
