import type { CSSProperties } from "react";
import type { CatalogItem, FilterKey, Topic } from "../types";
import Motif from "./Motif";

const Chevron = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 6 15 12 9 18" />
  </svg>
);

const badgeStyle: CSSProperties = {
  position: "absolute",
  right: 9,
  bottom: 9,
  background: "rgba(0,0,0,.72)",
  color: "#fff",
  font: "500 12px/1 'JetBrains Mono'",
  padding: "4px 7px",
  borderRadius: 3,
};

const kindTag: CSSProperties = {
  position: "absolute",
  left: 9,
  top: 9,
  display: "inline-flex",
  alignItems: "center",
  gap: 5,
  background: "rgba(0,0,0,.72)",
  color: "#fff",
  font: "600 10px/1 'JetBrains Mono'",
  letterSpacing: ".08em",
  padding: "5px 7px",
  borderRadius: 3,
};

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "video", label: "Watch" },
  { key: "article", label: "Read" },
  { key: "presentation", label: "Present" },
];

function Card({ v, onOpen }: { v: CatalogItem; onOpen: (v: CatalogItem) => void }) {
  const isArticle = v.type === "article";
  const isPresentation = v.type === "presentation";
  const badge = isArticle ? `${v.readTime} read` : v.duration;
  return (
    <button
      onClick={() => onOpen(v)}
      className="fc-card"
      style={{
        textAlign: "left",
        background: "var(--bg-2)",
        border: "1px solid var(--border)",
        borderRadius: 9,
        overflow: "hidden",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        padding: 0,
        font: "inherit",
        color: "inherit",
      }}
    >
      <span
        style={{
          position: "relative",
          display: "block",
          aspectRatio: "16/9",
          backgroundColor: "#0b0c11",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <Motif kind={v.motif} color={v.color} variant="card" />
        <span style={badgeStyle}>{badge}</span>
        {isArticle && (
          <span style={kindTag}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="7" x2="19" y2="7" />
              <line x1="5" y1="12" x2="19" y2="12" />
              <line x1="5" y1="17" x2="13" y2="17" />
            </svg>
            READ
          </span>
        )}
        {isPresentation && (
          <span style={kindTag}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="13" rx="1.5" />
              <line x1="9" y1="21" x2="15" y2="21" />
            </svg>
            PRESENT
          </span>
        )}
      </span>
      <span style={{ padding: "15px 16px 17px", display: "flex", flexDirection: "column", gap: 9 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            font: "600 11px/1 'JetBrains Mono'",
            letterSpacing: ".06em",
            textTransform: "uppercase",
            color: "var(--text-dim)",
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: 2, background: v.color }} />
          {v.topic}
        </span>
        <span style={{ font: "600 19px/1.28 Spectral, serif", color: "var(--text)", textWrap: "pretty" } as CSSProperties}>
          {v.title}
        </span>
        <span style={{ font: "300 13px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>
          {v.views} views · {v.date}
        </span>
      </span>
    </button>
  );
}

export default function Home({
  featured,
  gridVideos,
  topics,
  filter,
  setFilter,
  onOpen,
  watchFeatured,
}: {
  featured: CatalogItem;
  gridVideos: CatalogItem[];
  topics: Topic[];
  filter: FilterKey;
  setFilter: (f: FilterKey) => void;
  onOpen: (v: CatalogItem) => void;
  watchFeatured: () => void;
}) {
  return (
    <main>
      {/* hero */}
      <section
        style={{
          position: "relative",
          maxWidth: 1200,
          margin: "0 auto",
          padding: "64px 24px 56px",
          display: "grid",
          gridTemplateColumns: "1.05fr 1.25fr",
          gap: 56,
          alignItems: "center",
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
              color: "var(--yellow)",
              marginBottom: 22,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--yellow)" }} />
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
            But what <span style={{ fontStyle: "italic", color: "var(--primary, var(--blue))" }}>is</span> the Fourier Transform?
          </h1>
          <p style={{ font: "300 18px/1.65 'IBM Plex Sans'", color: "var(--text-dim)", maxWidth: "30em", marginBottom: 30 }}>
            {featured.desc}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button
              onClick={watchFeatured}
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
                transition: "filter .12s ease",
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              Watch now
            </button>
            <span style={{ font: "400 14.5px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>
              {featured.duration} · {featured.views} views
            </span>
          </div>
        </div>

        {/* animated player card */}
        <button
          onClick={watchFeatured}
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

      {/* divider label */}
      <section
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "26px 24px 0",
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          borderTop: "1px solid var(--border-soft)",
        }}
      >
        <h2 style={{ font: "600 26px/1.1 Spectral, serif", letterSpacing: "-.01em", color: "var(--text)", paddingTop: 26 }}>
          Latest explainers
        </h2>
        <a href="#" className="fc-navlink" style={{ font: "400 14px/1 'IBM Plex Sans'", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}>
          View all <Chevron />
        </a>
      </section>

      {/* grid */}
      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "20px 24px 8px" }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  font: "400 13px/1 'IBM Plex Sans'",
                  padding: "9px 16px",
                  borderRadius: 999,
                  cursor: "pointer",
                  background: active ? "var(--text)" : "var(--bg-2)",
                  color: active ? "var(--bg)" : "var(--text-dim)",
                  border: `1px solid ${active ? "var(--text)" : "var(--border)"}`,
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 26 }}>
          {gridVideos.map((v) => (
            <Card key={v.id} v={v} onOpen={onOpen} />
          ))}
        </div>
      </section>

      {/* topics */}
      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "52px 24px 16px" }}>
        <h2 style={{ font: "600 26px/1.1 Spectral, serif", letterSpacing: "-.01em", color: "var(--text)", marginBottom: 22 }}>
          Browse by topic
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {topics.map((t) => (
            <button
              key={t.name}
              className="fc-topic"
              style={
                {
                  "--c": t.color,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 9,
                  font: "400 14.5px/1 'IBM Plex Sans'",
                  color: "var(--text)",
                  background: "var(--bg-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 999,
                  padding: "11px 18px",
                  cursor: "pointer",
                } as CSSProperties
              }
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = t.color)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
            >
              <span style={{ width: 9, height: 9, borderRadius: 2, background: t.color }} />
              {t.name}
              <span style={{ font: "400 13px/1 'JetBrains Mono'", color: "var(--text-faint)" }}>{t.count}</span>
            </button>
          ))}
        </div>
      </section>

      {/* series band */}
      <section style={{ maxWidth: 1200, margin: "56px auto 0", padding: "0 24px" }}>
        <div
          style={{
            background: "var(--bg-2)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "40px 44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 32,
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: "34em" }}>
            <span style={{ font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--purple)" }}>
              Series
            </span>
            <h3 style={{ font: "600 28px/1.15 Spectral, serif", letterSpacing: "-.01em", color: "var(--text)", margin: "12px 0 10px" }}>
              The Essence of Linear Algebra
            </h3>
            <p style={{ font: "300 16px/1.6 'IBM Plex Sans'", color: "var(--text-dim)" }}>
              Nine chapters that rebuild vectors, transformations, and eigenvalues from visual intuition — no rote formulas.
            </p>
          </div>
          <button
            className="fc-softbtn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 9,
              font: "400 15px/1 'IBM Plex Sans'",
              padding: "14px 22px",
              borderRadius: 7,
              border: "1px solid var(--border)",
              background: "var(--bg)",
              color: "var(--text)",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            Start the series <Chevron />
          </button>
        </div>
      </section>
    </main>
  );
}
