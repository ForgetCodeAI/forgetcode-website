import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";

export default function Home({
  featured,
  onOpen,
}: {
  featured: CatalogItem;
  onOpen: (v: CatalogItem) => void;
}) {
  return (
    <main>
      {/* hero */}
      <section
        style={{
          position: "relative",
          maxWidth: 1200,
          margin: "0 auto",
          padding: "64px 24px 80px",
          display: "grid",
          gridTemplateColumns: "1.05fr 1.25fr",
          gap: 56,
          alignItems: "center",
          minHeight: "calc(100vh - 140px)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-10%",
            left: "30%",
            width: 420,
            height: 420,
            background: "radial-gradient(circle, color-mix(in srgb, var(--primary, var(--blue)) 16%, transparent), transparent 70%)",
            filter: "blur(20px)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
        <div style={{ position: "relative", zIndex: 1 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              font: "600 12px/1 'JetBrains Mono'",
              letterSpacing: ".1em",
              textTransform: "uppercase",
              color: "var(--text-dim)",
              marginBottom: 22,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--text-dim)" }} />
            Featured · {featured.topic}
          </span>
          <h1
            style={{
              font: "600 clamp(38px, 5vw, 60px)/1.04 Spectral, serif",
              letterSpacing: "-.015em",
              color: "var(--text)",
              marginBottom: 20,
              textWrap: "balance",
            } as CSSProperties}
          >
            {featured.title}
          </h1>
          <p style={{ font: "300 18px/1.65 'IBM Plex Sans'", color: "var(--text-dim)", maxWidth: "30em", marginBottom: 30 }}>
            {featured.desc}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button
              onClick={() => onOpen(featured)}
              className="fc-darken"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                font: "400 16px/1 'IBM Plex Sans'",
                padding: "15px 24px",
                borderRadius: 7,
                border: "none",
                background: "var(--text)",
                color: "var(--bg)",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "filter .12s ease",
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              Start presentation
            </button>
            <span style={{ font: "400 14.5px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>
              {featured.duration} · {featured.views} views
            </span>
          </div>
        </div>

        {/* animated player card */}
        <button
          onClick={() => onOpen(featured)}
          style={{
            position: "relative",
            zIndex: 1,
            aspectRatio: "16/10",
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid var(--border)",
            backgroundColor: "#0b0c11",
            backgroundImage: "linear-gradient(var(--hair) 1px, transparent 1px), linear-gradient(90deg, var(--hair) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
            boxShadow: "var(--shadow)",
            cursor: "pointer",
            padding: 0,
            animation: "sx-float 7s ease-in-out infinite",
          }}
        >
          <svg viewBox="0 0 520 320" preserveAspectRatio="xMidYMid meet" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
            <line x1="28" y1="170" x2="492" y2="170" stroke="rgba(255,255,255,.13)" strokeWidth="1.4" />
            <line x1="110" y1="28" x2="110" y2="312" stroke="rgba(255,255,255,.13)" strokeWidth="1.4" />
            <circle cx="110" cy="170" r="58" fill="none" stroke="#58C4DD" strokeWidth="2" opacity=".55" />
            <g style={{ transformBox: "view-box", transformOrigin: "110px 170px", animation: "sx-spin 7s linear infinite" } as CSSProperties}>
              <line x1="110" y1="170" x2="168" y2="170" stroke="#FFD86E" strokeWidth="2.5" />
              <circle cx="168" cy="170" r="5.5" fill="#FFD86E" />
            </g>
            <path
              d="M180,170 C212,98 244,98 276,170 C308,242 340,242 372,170 C404,98 436,98 468,170"
              fill="none"
              stroke="#5CD0B3"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="560"
              strokeDashoffset="560"
              style={{ animation: "sx-draw 5s ease-in-out infinite alternate" }}
            />
            <circle
              r="6"
              fill="#FFD86E"
              style={{
                offsetPath: "path('M180,170 C212,98 244,98 276,170 C308,242 340,242 372,170 C404,98 436,98 468,170')",
                offsetRotate: "0deg",
                animation: "sx-trace 5s ease-in-out infinite alternate",
              } as CSSProperties}
            />
          </svg>
          <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
            <span style={{ position: "relative", width: 80, height: 80, display: "grid", placeItems: "center" }}>
              <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#FFD86E", animation: "sx-pulse 2.4s ease-out infinite" }} />
              <span
                style={{
                  position: "relative",
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: "rgba(11,12,17,.72)",
                  border: "1.5px solid rgba(255,255,255,.72)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <svg width="27" height="27" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
              </span>
            </span>
          </span>
          <span style={{ position: "absolute", right: 12, bottom: 12, background: "rgba(0,0,0,.72)", color: "#fff", font: "500 12.5px/1 'JetBrains Mono'", padding: "5px 8px", borderRadius: 4 }}>
            {featured.duration}
          </span>
        </button>
      </section>
    </main>
  );
}
