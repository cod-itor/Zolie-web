"use client"

import { LogoMark } from "@/components/brand/logo"

/**
 * Last-resort error page when the root layout itself fails. It renders its own document (no providers,
 * no locale, maybe no CSS), so styles are inline, both languages are shown, and it follows the system
 * light/dark setting. Same brand mark, colours and pill button as the app.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: '"Plus Jakarta Sans", "Kantumruy Pro", ui-sans-serif, system-ui, sans-serif',
          background: "light-dark(#f4f0fc, #0d0620)",
          color: "light-dark(#170b2e, #f5f1ff)",
          colorScheme: "light dark",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Zolie — something went wrong</title>
        <main
          style={{
            width: "100%",
            maxWidth: 440,
            padding: "40px 28px",
            borderRadius: 28,
            border: "1px solid light-dark(#e3dcf0, #2e2349)",
            background: "light-dark(#ffffff, #170b2e)",
            boxShadow: "0 12px 24px 0 rgb(23 11 46 / 0.1), 0 32px 64px 0 rgb(23 11 46 / 0.16)",
          }}
        >
          {/* Sized by its box, so the mark stays 48 px even if the stylesheet never loaded */}
          <div style={{ width: 48, height: 48, margin: "0 auto" }}>
            <LogoMark className="size-12" />
          </div>
          <h1 style={{ fontSize: 26, lineHeight: "34px", letterSpacing: "-0.01em", margin: "20px 0 6px" }}>
            Zolie didn’t load
          </h1>
          <p lang="km" style={{ margin: "0 0 12px", fontSize: 17, lineHeight: "30px", fontWeight: 600 }}>
            Zolie មិនបានផ្ទុកទេ
          </p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: "24px", color: "light-dark(#5a4f73, #c9bfe0)" }}>
            Something on our side broke. Please try again.
          </p>
          <p
            lang="km"
            style={{ margin: "4px 0 28px", fontSize: 15, lineHeight: "26px", color: "light-dark(#5a4f73, #c9bfe0)" }}
          >
            មានបញ្ហានៅខាងយើង។ សូមព្យាយាមម្តងទៀត។
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 48,
              padding: "0 28px",
              borderRadius: 999,
              border: 0,
              background: "#7b2ff2",
              color: "#fff",
              font: "inherit",
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 8px 24px -4px rgb(123 47 242 / 0.32)",
            }}
          >
            Try again · ព្យាយាមម្តងទៀត
          </button>
        </main>
      </body>
    </html>
  )
}
