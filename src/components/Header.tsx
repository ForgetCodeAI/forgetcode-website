import type { CSSProperties } from "react";

const Wordmark = ({ size = 20 }: { size?: number }) => (
  <span style={{ font: `500 ${size}px/1 'IBM Plex Sans'`, letterSpacing: "-.015em", color: "var(--text)" }}>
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
);

const iconBtn: CSSProperties = {
  width: 38,
  height: 38,
  display: "grid",
  placeItems: "center",
  borderRadius: 6,
  border: "1px solid var(--border)",
  background: "var(--bg-2)",
  cursor: "pointer",
};

const navLink: CSSProperties = {
  font: "400 14.5px/1 'IBM Plex Sans'",
  textDecoration: "none",
  padding: "6px 0",
};

export default function Header({
  isDark,
  primary,
  toggleTheme,
  goHome,
}: {
  isDark: boolean;
  primary: string;
  toggleTheme: () => void;
  goHome: () => void;
}) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "color-mix(in srgb, var(--bg) 86%, transparent)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border-soft)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          padding: "7px 24px",
          font: "400 12.5px/1 'IBM Plex Sans'",
          color: "var(--text-dim)",
          borderBottom: "1px solid var(--border-soft)",
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: "var(--green)",
            animation: "sx-blink 2.2s ease-in-out infinite",
          }}
        />
        <span>
          Built with <span style={{ color: "var(--text)", fontWeight: 600 }}>Manim</span> —
          mathematics, animated in your browser.
        </span>
      </div>

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          padding: "15px 24px",
        }}
      >
        <button
          onClick={goHome}
          style={{ display: "flex", alignItems: "center", gap: 11, background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          <span style={{ display: "grid", gridTemplateColumns: "repeat(2, 9px)", gridTemplateRows: "repeat(2, 9px)", gap: 3.5 }}>
            <span style={{ background: "#FC6255", borderRadius: 2 }} />
            <span style={{ background: "#FFD86E", borderRadius: 2 }} />
            <span style={{ background: "#5CD0B3", borderRadius: 2 }} />
            <span style={{ background: "#58C4DD", borderRadius: 2 }} />
          </span>
          <Wordmark />
        </button>

        <nav style={{ display: "flex", alignItems: "center", gap: 30, marginLeft: "auto" }}>
          <a href="#" style={{ ...navLink, color: "var(--text)", borderBottom: `1.5px solid ${primary || "var(--blue)"}` }}>
            Explore
          </a>
          <a href="#" className="fc-navlink" style={navLink}>Topics</a>
          <a href="#" className="fc-navlink" style={navLink}>Series</a>
          <a href="#" className="fc-navlink" style={navLink}>Articles</a>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button aria-label="Search" className="fc-iconbtn" style={iconBtn}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.5" y2="16.5" />
            </svg>
          </button>
          <button onClick={toggleTheme} aria-label="Toggle theme" className="fc-iconbtn" style={iconBtn}>
            {isDark ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4.2" />
                <line x1="12" y1="2.5" x2="12" y2="5" />
                <line x1="12" y1="19" x2="12" y2="21.5" />
                <line x1="2.5" y1="12" x2="5" y2="12" />
                <line x1="19" y1="12" x2="21.5" y2="12" />
                <line x1="5.2" y1="5.2" x2="6.9" y2="6.9" />
                <line x1="17.1" y1="17.1" x2="18.8" y2="18.8" />
                <line x1="5.2" y1="18.8" x2="6.9" y2="17.1" />
                <line x1="17.1" y1="6.9" x2="18.8" y2="5.2" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            )}
          </button>
          <button
            className="fc-brighten"
            style={{
              font: "400 14px/1 'IBM Plex Sans'",
              padding: "11px 17px",
              borderRadius: 6,
              border: "none",
              background: primary || "var(--blue)",
              color: "var(--on-accent)",
              cursor: "pointer",
            }}
          >
            Subscribe
          </button>
        </div>
      </div>
    </header>
  );
}
