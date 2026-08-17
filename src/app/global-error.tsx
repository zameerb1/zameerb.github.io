"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The root layout itself failed, so this renders with no styles/fonts.
  return (
    <html lang="en">
      <body
        style={{
          display: "flex",
          minHeight: "100vh",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          background: "#faf3e9",
          color: "#2f2219",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <h1 style={{ fontSize: "22px", fontWeight: 700 }}>
          Deepwell hit a snag
        </h1>
        <p style={{ maxWidth: "380px", color: "#6b5544" }}>
          The whole page failed to load. Your sessions and coins are safe on the
          server.
        </p>
        <button
          onClick={reset}
          style={{
            cursor: "pointer",
            borderRadius: "999px",
            border: "none",
            background: "#e9a23b",
            color: "#2f2219",
            fontWeight: 600,
            padding: "10px 24px",
          }}
        >
          Reload
        </button>
      </body>
    </html>
  );
}
