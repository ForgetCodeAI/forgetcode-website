import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";
import Motif from "./Motif";
import { renderMath } from "../lib/math";

const actionBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 7,
  font: "400 13.5px/1 'IBM Plex Sans'",
  padding: "9px 14px",
  borderRadius: 6,
  border: "1px solid var(--border)",
  background: "var(--bg-2)",
  color: "var(--text-dim)",
  cursor: "pointer",
};

export default function Watch({
  current,
  related,
  isPlaying,
  showMath,
  play,
  togglePlay,
  onOpen,
  goHome,
}: {
  current: CatalogItem;
  related: CatalogItem[];
  isPlaying: boolean;
  showMath: boolean;
  play: () => void;
  togglePlay: () => void;
  onOpen: (v: CatalogItem) => void;
  goHome: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    renderMath(ref.current);
  }, [current.id, showMath]);

  return (
    <main ref={ref} style={{ maxWidth: 1200, margin: "0 auto", padding: "22px 24px 80px" }}>
      <button
        onClick={goHome}
        className="fc-navlink"
        style={{ display: "inline-flex", alignItems: "center", gap: 7, font: "400 14px/1 'IBM Plex Sans'", background: "none", border: "none", cursor: "pointer", padding: "6px 0", marginBottom: 18 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to explore
      </button>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 350px", gap: 36, alignItems: "start" }}>
        <div>
          {/* player */}
          <div
            style={
              {
                "--c": current.color,
                position: "relative",
                aspectRatio: "16/9",
                borderRadius: 11,
                overflow: "hidden",
                border: "1px solid var(--border)",
                backgroundColor: "#0b0c11",
                backgroundImage: "linear-gradient(var(--hair) 1px, transparent 1px), linear-gradient(90deg, var(--hair) 1px, transparent 1px)",
                backgroundSize: "34px 34px",
                boxShadow: "var(--shadow)",
              } as CSSProperties
            }
          >
            <svg viewBox="0 0 520 300" preserveAspectRatio="xMidYMid meet" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <line x1="28" y1="160" x2="492" y2="160" stroke="rgba(255,255,255,.13)" strokeWidth="1.4" />
              <line x1="110" y1="24" x2="110" y2="296" stroke="rgba(255,255,255,.13)" strokeWidth="1.4" />
              <circle cx="110" cy="160" r="56" fill="none" stroke="#58C4DD" strokeWidth="2" opacity=".55" />
              <g style={{ transformBox: "view-box", transformOrigin: "110px 160px", animation: "sx-spin 8s linear infinite" } as CSSProperties}>
                <line x1="110" y1="160" x2="166" y2="160" stroke="#FFD86E" strokeWidth="2.5" />
                <circle cx="166" cy="160" r="5.5" fill="#FFD86E" />
              </g>
              <path d="M180,160 C212,92 244,92 276,160 C308,228 340,228 372,160 C404,92 436,92 468,160" fill="none" stroke="var(--c, #5CD0B3)" strokeWidth="3" strokeLinecap="round" strokeDasharray="560" strokeDashoffset="560" style={{ animation: "sx-draw 6s ease-in-out infinite alternate" }} />
              <circle r="6" fill="#FFD86E" style={{ offsetPath: "path('M180,160 C212,92 244,92 276,160 C308,228 340,228 372,160 C404,92 436,92 468,160')", offsetRotate: "0deg", animation: "sx-trace 6s ease-in-out infinite alternate" } as CSSProperties} />
            </svg>

            {!isPlaying && (
              <button onClick={play} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(11,12,17,.18)", border: "none", cursor: "pointer" }}>
                <span style={{ position: "relative", width: 82, height: 82, display: "grid", placeItems: "center" }}>
                  <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#FFD86E", animation: "sx-pulse 2.4s ease-out infinite" }} />
                  <span style={{ position: "relative", width: 82, height: 82, borderRadius: "50%", background: "rgba(11,12,17,.72)", border: "1.5px solid rgba(255,255,255,.75)", display: "grid", placeItems: "center" }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </span>
              </button>
            )}

            {/* control bar */}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 16px", background: "linear-gradient(transparent, rgba(0,0,0,.7))" }}>
              <div style={{ height: 4, borderRadius: 3, background: "rgba(255,255,255,.22)", position: "relative", marginBottom: 11 }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "22%", borderRadius: 3, background: "var(--c, #5CD0B3)" }} />
                <div style={{ position: "absolute", left: "22%", top: "50%", width: 12, height: 12, borderRadius: "50%", background: "#fff", transform: "translate(-50%, -50%)" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, color: "#fff" }}>
                <button onClick={togglePlay} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "grid", placeItems: "center", padding: 0 }}>
                  {isPlaying ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  )}
                </button>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
                <span style={{ font: "500 13px/1 'JetBrains Mono'", color: "rgba(255,255,255,.92)" }}>6:08 / {current.duration}</span>
                <span style={{ marginLeft: "auto" }} />
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19 12a7 7 0 0 0-.1-1.3l2-1.6-2-3.5-2.4 1a7 7 0 0 0-2.2-1.3L14 2h-4l-.3 2.6a7 7 0 0 0-2.2 1.3l-2.4-1-2 3.5 2 1.6A7 7 0 0 0 5 12c0 .4 0 .9.1 1.3l-2 1.6 2 3.5 2.4-1a7 7 0 0 0 2.2 1.3L10 22h4l.3-2.6a7 7 0 0 0 2.2-1.3l2.4 1 2-3.5-2-1.6c.1-.4.1-.9.1-1.3z" />
                </svg>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              </div>
            </div>
          </div>

          {/* title + meta */}
          <h1 style={{ font: "600 clamp(28px, 3.4vw, 38px)/1.12 Spectral, serif", letterSpacing: "-.015em", color: "var(--text)", margin: "26px 0 16px", textWrap: "balance" } as CSSProperties}>
            {current.title}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", paddingBottom: 20, borderBottom: "1px solid var(--border-soft)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-dim)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: current.color }} />
              {current.topic}
            </span>
            <span style={{ font: "300 14px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>
              {current.views} views · {current.date} · {current.duration}
            </span>
            <div style={{ marginLeft: "auto", display: "flex", gap: 9 }}>
              <button className="fc-softbtn" style={actionBtn}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4-8a2.5 2.5 0 0 1 2.5 2.5V8h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.4 19H7" /></svg>Like
              </button>
              <button className="fc-softbtn" style={actionBtn}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.6" y1="13.5" x2="15.4" y2="17.5" /><line x1="15.4" y1="6.5" x2="8.6" y2="10.5" /></svg>Share
              </button>
              <button className="fc-softbtn" style={actionBtn}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>Save
              </button>
            </div>
          </div>

          {/* description */}
          <p style={{ font: "300 16.5px/1.7 'IBM Plex Sans'", color: "var(--text-dim)", margin: "24px 0" }}>{current.desc}</p>

          {/* notes / formula */}
          {showMath && current.formula && (
            <div style={{ background: "var(--bg-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "24px 26px", margin: "8px 0 32px" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: 16 }}>
                <span style={{ width: 6, height: 6, borderRadius: 2, background: "var(--text-faint)" }} />
                The key idea
              </span>
              <div data-math="true" style={{ fontSize: 22, color: "var(--text)", textAlign: "center", padding: "8px 0 14px", overflowX: "auto" }}>
                {current.formula}
              </div>
              {current.note && (
                <p data-math="true" style={{ font: "300 15px/1.65 'IBM Plex Sans'", color: "var(--text-dim)" }}>
                  {current.note}
                </p>
              )}
            </div>
          )}

          {/* chapters */}
          {current.chapters && current.chapters.length > 0 && (
            <>
              <h3 style={{ font: "600 20px/1 Spectral, serif", color: "var(--text)", marginBottom: 14 }}>Chapters</h3>
              <div style={{ display: "flex", flexDirection: "column", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                {current.chapters.map((ch) => (
                  <button
                    key={ch.t}
                    className="fc-chapter"
                    style={{ display: "flex", alignItems: "center", gap: 16, textAlign: "left", padding: "13px 18px", background: "var(--bg-2)", border: "none", borderBottom: "1px solid var(--border-soft)", cursor: "pointer", font: "inherit" }}
                  >
                    <span style={{ font: "500 13px/1 'JetBrains Mono'", color: "var(--primary, var(--blue))", minWidth: 46 }}>{ch.t}</span>
                    <span style={{ font: "400 15px/1.3 'IBM Plex Sans'", color: "var(--text)" }}>{ch.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* up next */}
        <aside>
          <h3 style={{ font: "600 18px/1 Spectral, serif", color: "var(--text)", marginBottom: 16 }}>Up next</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {related.map((v) => (
              <button key={v.id} onClick={() => onOpen(v)} style={{ display: "flex", gap: 13, textAlign: "left", background: "none", border: "none", cursor: "pointer", padding: 0, font: "inherit" }}>
                <span
                  style={{
                    position: "relative",
                    flex: "none",
                    width: 128,
                    aspectRatio: "16/10",
                    borderRadius: 7,
                    overflow: "hidden",
                    backgroundColor: "#0b0c11",
                    backgroundImage: "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                    border: "1px solid var(--border)",
                  }}
                >
                  <Motif kind={v.motif} color={v.color} variant="small" />
                  <span style={{ position: "absolute", right: 5, bottom: 5, background: "rgba(0,0,0,.72)", color: "#fff", font: "500 10px/1 'JetBrains Mono'", padding: "2px 5px", borderRadius: 3 }}>{v.duration}</span>
                </span>
                <span style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 1 }}>
                  <span style={{ font: "600 14.5px/1.3 Spectral, serif", color: "var(--text)", textWrap: "pretty" } as CSSProperties}>{v.title}</span>
                  <span style={{ font: "500 11px/1 'JetBrains Mono'", letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-faint)" }}>{v.topic}</span>
                  <span style={{ font: "300 12px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>{v.views} views</span>
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
