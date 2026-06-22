import type { CSSProperties } from "react";

const colTitle: CSSProperties = {
  font: "600 12px/1 'JetBrains Mono'",
  letterSpacing: ".08em",
  textTransform: "uppercase",
  color: "var(--text-faint)",
  marginBottom: 3,
};

const link: CSSProperties = { font: "300 14px/1 'IBM Plex Sans'" };

const Column = ({ title, links }: { title: string; links: string[] }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
    <span style={colTitle}>{title}</span>
    {links.map((l) => (
      <a key={l} href="#" className="fc-footlink" style={link}>
        {l}
      </a>
    ))}
  </div>
);

export default function Footer() {
  return (
    <footer style={{ borderTop: "1px solid var(--border-soft)", marginTop: 64 }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "48px 24px",
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr 1fr 1fr",
          gap: 36,
        }}
      >
        <div>
          <span style={{ font: "500 19px/1 'IBM Plex Sans'", letterSpacing: "-.015em", color: "var(--text)" }}>
            Forget
            <span
              style={{
                background: "linear-gradient(95deg, #FC6255, #FFD86E 35%, #5CD0B3 65%, #58C4DD)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                marginLeft: 5,
              }}
            >
              Code
            </span>
          </span>
          <p style={{ font: "300 14px/1.6 'IBM Plex Sans'", color: "var(--text-faint)", marginTop: 14, maxWidth: "24em" }}>
            Visual explainers for the concepts behind the code. Rendered with Manim, in your browser.
          </p>
        </div>
        <Column title="Explore" links={["Latest", "Series", "Articles"]} />
        <Column title="Topics" links={["Algorithms", "Linear Algebra", "Neural Networks"]} />
        <Column title="Project" links={["About", "GitHub", "Newsletter"]} />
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
