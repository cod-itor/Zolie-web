import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"

import { SIDEBAR_BOOT_SCRIPT } from "@/components/layout/sidebar-boot"
import { Providers } from "@/components/providers"
import "./globals.css"

// Fonts are self-hosted (no request to Google at build or run time).
const jakarta = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2", weight: "200 800" },
    { path: "./fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2", weight: "200 800" },
  ],
  variable: "--font-jakarta",
  display: "swap",
})

const kantumruy = localFont({
  src: "./fonts/kantumruy-pro-khmer-wght-normal.woff2",
  weight: "100 700",
  variable: "--font-kantumruy",
  display: "swap",
})

const koulen = localFont({
  src: "./fonts/koulen-khmer-400-normal.woff2",
  weight: "400",
  variable: "--font-koulen",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Zolie — One app for everything Cambodia shares",
    template: "%s · Zolie",
  },
  description: "Your feed, Clips, 24-hour stories, chats and what's on this weekend — in English and Khmer.",
  applicationName: "Zolie",
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f0fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0620" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${kantumruy.variable} ${koulen.variable}`}>
      <head>
        {/* Restores the sidebar's expanded/collapsed state before the first paint (no layout jump) */}
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
