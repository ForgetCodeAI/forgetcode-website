import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";
import { usePresentation, type PStep } from "../hooks/usePresentation";
import { renderMath } from "../lib/math";
import { GridVisual, VectorVisual, SplitVisual, ShearVisual } from "./PresentationVisuals";

// The video/diagram mockup frame always looks like dark video-player chrome,
// regardless of site theme — same treatment as the hero player card on Home.
const frame: CSSProperties = {
  position: "relative",
  borderRadius: 16,
  overflow: "hidden",
  border: "1px solid var(--border)",
  backgroundColor: "#0b0c11",
  backgroundImage:
    "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
  backgroundSize: "50px 50px",
  boxShadow: "var(--shadow)",
};

function PlayingChrome({ color }: { color: string }) {
  return (
    <>
      <span style={{ position: "absolute", left: 16, top: 14, display: "inline-flex", alignItems: "center", gap: 8, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".1em", color: "#fff", background: "rgba(11,12,17,.6)", padding: "6px 10px", borderRadius: 5, backdropFilter: "blur(4px)" }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#fff", animation: "sx-blink 1.4s ease-in-out infinite" }} />
        PLAYING
      </span>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 14, background: "linear-gradient(transparent, rgba(0,0,0,.6))" }}>
        <div style={{ height: 4, borderRadius: 3, background: "rgba(255,255,255,.2)", overflow: "hidden" }}>
          <div style={{ height: "100%", background: color, transformOrigin: "left", animation: "sx-vprog 8s linear infinite" }} />
        </div>
      </div>
    </>
  );
}

function StepContent({ st, color, reading }: { st: PStep; color: string; reading: boolean }) {
  switch (st.kind) {
    case "title":
      return (
        <div style={{ width: 880, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9, font: "600 13px/1 'JetBrains Mono'", letterSpacing: ".14em", textTransform: "uppercase", color, marginBottom: 24 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
            Forget Code · Universal explainer
          </span>
          <h2 style={{ font: "600 56px/1.07 Spectral, serif", color: "var(--text)", letterSpacing: "-.02em", marginBottom: 20, textWrap: "balance" } as CSSProperties}>{st.title}</h2>
          <p style={{ font: "300 22px/1.5 'IBM Plex Sans'", color: "var(--text-dim)", maxWidth: "22em" }}>{st.sub}</p>
        </div>
      );
    case "text":
      return (
        <div style={{ width: 720, padding: 8 }}>
          {st.heading && <h3 style={{ font: "600 13px/1 'JetBrains Mono'", letterSpacing: ".14em", textTransform: "uppercase", color, marginBottom: 22 }}>{st.heading}</h3>}
          {st.lines.map((ln) => (
            <p key={ln.i} style={{ font: "400 26px/1.55 Spectral, serif", color: "var(--text)", marginBottom: 18, textWrap: "pretty" } as CSSProperties}>{ln.t}</p>
          ))}
        </div>
      );
    case "formula":
      return (
        <div style={{ width: 760, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "var(--text)", marginBottom: 34 }}>{st.heading}</h3>
          <div data-math="true" style={{ fontSize: 32, color: "var(--text)", marginBottom: 28 }}>{st.tex}</div>
          <p style={{ font: "300 18px/1.5 'IBM Plex Sans'", color: "var(--text-dim)", maxWidth: "28em" }}>{st.sub}</p>
        </div>
      );
    case "closing":
      return (
        <div style={{ width: 800, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <span style={{ display: "grid", placeItems: "center", width: 56, height: 56, borderRadius: "50%", border: `2px solid ${color}`, color, marginBottom: 26 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </span>
          <h2 style={{ font: "600 48px/1.1 Spectral, serif", color: "var(--text)", letterSpacing: "-.02em", marginBottom: 16, textWrap: "balance" } as CSSProperties}>{st.title}</h2>
          <p style={{ font: "300 21px/1.5 'IBM Plex Sans'", color: "var(--text-dim)", maxWidth: "24em" }}>{st.sub}</p>
        </div>
      );
    case "visual":
      return (
        <div style={{ width: 900, display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "var(--text)", marginBottom: 8 }}>{st.heading}</h3>
            {st.lines.map((ln) => (
              <p key={ln.i} style={{ font: "300 16px/1.55 'IBM Plex Sans'", color: "var(--text-dim)" }}>{ln.t}</p>
            ))}
          </div>
          <div style={{ ...frame, width: 900, height: 500 }}>
            {st.visual === "grid" && <GridVisual />}
            {st.visual === "vector" && <VectorVisual />}
            {st.visual === "split" && <SplitVisual />}
          </div>
        </div>
      );
    case "video":
      return (
        <div style={{ width: 900, display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "var(--text)", marginBottom: 8 }}>{st.heading}</h3>
            {st.lines.map((ln) => (
              <p key={ln.i} style={{ font: "300 16px/1.55 'IBM Plex Sans'", color: "var(--text-dim)" }}>{ln.t}</p>
            ))}
          </div>
          <div style={{ ...frame, width: 900, height: 506 }}>
            <ShearVisual />
            <PlayingChrome color={color} />
          </div>
        </div>
      );
    case "explainer":
      return (
        <div style={{ width: 840, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ ...frame, width: 840, height: 400 }}>
            <ShearVisual />
            <PlayingChrome color={color} />
          </div>
          {reading && (
            <div style={{ width: 840, borderTop: "1px solid var(--border-soft)", paddingTop: 16 }}>
              <h3 style={{ font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".12em", textTransform: "uppercase", color, marginBottom: 12 }}>{st.heading}</h3>
              {st.articleLines.map((ln) => (
                <p key={ln.i} style={{ font: "400 18px/1.6 Spectral, serif", color: "var(--reading)", marginBottom: 12, textWrap: "pretty" } as CSSProperties}>{ln.t}</p>
              ))}
            </div>
          )}
        </div>
      );
    default:
      return null;
  }
}

// Section height controls how much scroll distance is spent "scrubbing"
// through a step before the next one takes over. Mirrors the WEIGHT table
// in usePresentation — each unit of weight is one viewport-height of scroll.
const VH_PER_WEIGHT = 100;

// Fade + drift envelope: content rises in from below, holds centered, then
// drifts up and out — a pinned scroll-scrub, not a click-triggered jump.
// The first step has nothing to fade in from, and the last has nothing to
// fade out to, so both stay fully visible at their open boundary.
function scrubStyle(pr: number, isFirst: boolean, isLast: boolean): CSSProperties {
  const fadeIn = isFirst ? 1 : Math.min(1, pr / 0.18);
  const fadeOut = isLast ? 1 : Math.min(1, (1 - pr) / 0.18);
  const opacity = Math.max(0, Math.min(fadeIn, fadeOut));
  const drift = (0.5 - pr) * 90;
  const scale = 0.94 + 0.06 * Math.max(0, Math.min(fadeIn, fadeOut));
  return { opacity, transform: `translateY(${drift}px) scale(${scale})` };
}

const iconBtn: CSSProperties = {
  flex: "none",
  width: 38,
  height: 38,
  borderRadius: "50%",
  border: "1px solid var(--border)",
  background: "color-mix(in srgb, var(--bg-2) 70%, transparent)",
  color: "var(--text)",
  cursor: "pointer",
  display: "grid",
  placeItems: "center",
};

export default function Presentation({ item, goHome }: { item: CatalogItem; goHome: () => void }) {
  const p = usePresentation(item);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    renderMath(rootRef.current);
  }, [item.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        p.nextStep();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        p.prevStep();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p.nextStep, p.prevStep]);

  return (
    <div ref={rootRef} style={{ position: "relative", background: "var(--bg)" }}>
      {/* overall scroll progress */}
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 3, zIndex: 11, background: "var(--border-soft)" }}>
        <div style={{ height: "100%", width: `${p.overallProgress * 100}%`, background: "var(--text)" }} />
      </div>

      {/* top bar */}
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 10, padding: "20px 26px 14px", display: "flex", alignItems: "center", gap: 16, background: "linear-gradient(color-mix(in srgb, var(--bg) 72%, transparent), transparent)" }}>
        <button onClick={goHome} aria-label="Close" className="fc-glassbtn" style={{ ...iconBtn, width: 40, height: 40, backdropFilter: "blur(6px)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--text-dim)" }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: item.color }} />
          {item.topic}
        </span>
        <span style={{ font: "600 16px/1 Spectral, serif", color: "var(--text)" }}>{item.title}</span>
        <span style={{ marginLeft: "auto" }} />
        <span style={{ font: "500 13px/1 'JetBrains Mono'", color: "var(--text-faint)" }}>{p.progress}</span>
        <button onClick={p.toggleReading} aria-label="Toggle reading panel" title="Reading panel" className="fc-glassbtn-ring" style={{ flex: "none", height: 34, padding: "0 13px", borderRadius: 999, border: "1px solid var(--border)", background: p.reading ? "var(--bg-3)" : "color-mix(in srgb, var(--bg-2) 70%, transparent)", color: "var(--text)", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".06em", backdropFilter: "blur(6px)" }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3z" /><path d="M21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" /></svg>
          Read
        </button>
      </div>

      {/* transcript: the active step's narration line, shown whenever Read is on */}
      <div style={{ position: "fixed", left: "50%", bottom: 34, transform: "translateX(-50%)", maxWidth: 560, zIndex: 6, display: "flex", justifyContent: "center", pointerEvents: "none", padding: "0 18px" }}>
        <p style={{ textAlign: "center", font: "300 13.5px/1.5 'IBM Plex Sans'", color: "var(--text)", background: "color-mix(in srgb, var(--bg-2) 70%, transparent)", padding: "8px 14px", borderRadius: 8, backdropFilter: "blur(6px)", border: "1px solid var(--border-soft)", opacity: p.reading && p.caption ? 1 : 0, transition: "opacity .3s ease" }}>
          {p.caption}
        </p>
      </div>

      {/* One tall scroll track; a single pinned stage cross-fades every step
          based on where you are in it — no per-step dead zones. */}
      <div ref={p.setStageRef} style={{ position: "relative", height: `${p.totalWeight * VH_PER_WEIGHT}vh` }}>
        <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden" }}>
          {p.steps.map((st, idx) => {
            const pr = p.localProgress[idx] ?? 0;
            const active = idx === p.activeIdx;
            return (
              <div
                key={st.i}
                style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: active ? "auto" : "none" }}
              >
                <div style={scrubStyle(pr, idx === 0, idx === p.steps.length - 1)}>
                  <StepContent st={st} color={item.color} reading={p.reading} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
