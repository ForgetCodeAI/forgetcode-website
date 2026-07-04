export default function Footer() {
  return (
    <footer style={{ borderTop: "1px solid var(--border-soft)", marginTop: 64 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 24px" }}>
        <span style={{ font: "500 19px/1 'IBM Plex Sans'", letterSpacing: "-.015em", color: "var(--text)" }}>
          Forget
          <span style={{ fontWeight: 600, marginLeft: 5 }}>Code</span>
        </span>
        <p style={{ font: "300 14px/1.6 'IBM Plex Sans'", color: "var(--text-faint)", marginTop: 14, maxWidth: "24em" }}>
          Visual explainers for the concepts behind the code. Rendered with Manim, in your browser.
        </p>
      </div>
      <div style={{ borderTop: "1px solid var(--border-soft)" }}>
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "18px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            font: "300 13px/1 'IBM Plex Sans'",
            color: "var(--text-faint)",
          }}
        >
          <span>© 2026 ForgetCode</span>
          <span>Made for the curious.</span>
        </div>
      </div>
    </footer>
  );
}
