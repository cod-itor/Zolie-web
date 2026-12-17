"use client"

/**
 * Last-resort error page when the root layout itself fails. It renders its own
 * document, so styles are inline and it follows the system light/dark setting.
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
          fontFamily: "system-ui, sans-serif",
          background: "light-dark(#f7f4fd, #0d0620)",
          color: "light-dark(#170b2e, #f4efff)",
          colorScheme: "light dark",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Zolie — something went wrong</title>
        <div>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Zolie didn’t load</h1>
          <p style={{ margin: "0 0 24px", opacity: 0.7 }}>Something on our side broke. Please try again.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 48,
              padding: "0 24px",
              borderRadius: 999,
              border: 0,
              background: "#7b2ff2",
              color: "#fff",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
