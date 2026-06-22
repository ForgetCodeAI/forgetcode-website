import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";
import { synthBody } from "../lib/synthBody";
import { useNarration, type NarrSeg } from "../hooks/useNarration";
import { renderMath } from "../lib/math";
import Motif from "./Motif";

const PlayDot = ({ onClick, top }: { onClick: () => void; top: number }) => (
  <button
    onClick={onClick}
    title="Play from here"
    style={{
      position: "absolute",
      left: -46,
      top,
      width: 30,
      height: 30,
      borderRadius: "50%",
      border: "1px solid var(--border)",
      background: "var(--bg-2)",
      color: "var(--text-dim)",
      cursor: "pointer",
      display: "grid",
      placeItems: "center",
      opacity: "var(--gop, 0)",
      transition: "opacity .14s ease, color .14s ease, border-color .14s ease",
      padding: 0,
      zIndex: 2,
    }}
  >
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
  </button>
);

const RATES = [
  { r: 0.85, l: "0.85×" },
  { r: 1, l: "1×" },
  { r: 1.25, l: "1.25×" },
  { r: 1.5, l: "1.5×" },
];

const segBase: CSSProperties = {
  position: "relative",
  margin: "0 0 26px -18px",
  paddingLeft: 16,
  borderLeft: "2px solid transparent",
  borderRadius: 4,
  transition: "background .25s ease, border-color .25s ease",
};

export default function Article({ item, goHome }: { item: CatalogItem; goHome: () => void }) {
  const ref = useRef<HTMLElement>(null);

  const segs = useMemo(() => {
    const raw = item.body && item.body.length ? item.body : synthBody(item);
    return raw.map((s, i) => {
      const text = "text" in s ? s.text : "";
      return {
        i,
        kind: s.kind,
        text,
        tex: s.kind === "formula" ? s.tex : "",
        color: ("color" in s && s.color) || item.color,
        motif: "motif" in s ? s.motif : undefined,
        words:
          s.kind === "formula"
            ? []
            : text.split(/\s+/).filter(Boolean).map((t, wi) => ({ i: wi, t })),
      };
    });
  }, [item]);

  const narrSegs: NarrSeg[] = useMemo(
    () => segs.map((s) => ({ i: s.i, kind: s.kind, text: s.text, words: s.words })),
    [segs]
  );

  const { artSeg, playing, rate, toggle, playFrom, setRate, restart, search } = useNarration(
    narrSegs,
    ref
  );

  useEffect(() => {
    renderMath(ref.current);
  }, [item.id]);

  const segCount = segs.length;
  const segDone = artSeg >= 0 ? artSeg + 1 : 0;
  const progressPct = segCount ? `${Math.round((segDone / segCount) * 100)}%` : "0%";

  const Words = ({ words }: { words: { i: number; t: string }[] }) => (
    <>
      {words.map((w) => (
        <span key={w.i} data-w={w.i} style={{ transition: "background .1s ease" }}>
          {w.t}{" "}
        </span>
      ))}
    </>
  );

  return (
    <>
      <main ref={ref} style={{ maxWidth: 720, margin: "0 auto", padding: "26px 24px 150px" }}>
        <button
          onClick={goHome}
          className="fc-navlink"
          style={{ display: "inline-flex", alignItems: "center", gap: 7, font: "400 14px/1 'IBM Plex Sans'", background: "none", border: "none", cursor: "pointer", padding: "6px 0", marginBottom: 26 }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back to explore
        </button>

        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--text-dim)", marginBottom: 18 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: item.color }} />
          {item.topic}
        </span>
        <h1 style={{ font: "600 clamp(32px, 4.4vw, 46px)/1.1 Spectral, serif", letterSpacing: "-.015em", color: "var(--text)", marginBottom: 18, textWrap: "balance" } as CSSProperties}>
          {item.title}
        </h1>

        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", marginBottom: 22 }}>
          <span style={{ font: "300 14px/1 'IBM Plex Sans'", color: "var(--text-faint)" }}>
            {item.readTime} read · {item.date} · {item.views} views
          </span>
          <button
            onClick={toggle}
            className="fc-brighten"
            style={{ display: "inline-flex", alignItems: "center", gap: 9, font: "400 14px/1 'IBM Plex Sans'", padding: "11px 18px", borderRadius: 8, border: "none", background: "var(--primary, var(--blue))", color: "var(--on-accent)", cursor: "pointer" }}
          >
            {playing ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                Pause narration
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                Listen to this article
              </>
            )}
          </button>
        </div>

        <p style={{ font: "300 13.5px/1.6 'IBM Plex Sans'", color: "var(--text-faint)", borderLeft: "2px solid var(--primary, var(--blue))", paddingLeft: 14, marginBottom: 38 }}>
          Press play and the article reads itself aloud — highlighting each line and animating as it goes.
          Hover any paragraph and tap its play icon to start from there, or search to jump.
        </p>

        <article>
          {segs.map((seg) => {
            if (seg.kind === "lead")
              return (
                <p key={seg.i} data-seg={seg.i} className="fc-seg" style={{ ...segBase, font: "400 22px/1.78 Spectral, serif", color: "var(--reading)", marginBottom: 30 }}>
                  <PlayDot onClick={() => playFrom(seg.i)} top={5} />
                  <Words words={seg.words} />
                </p>
              );
            if (seg.kind === "h2")
              return (
                <h2 key={seg.i} data-seg={seg.i} className="fc-seg" style={{ ...segBase, font: "600 28px/1.25 Spectral, serif", color: "var(--text)", margin: "44px 0 14px -18px" }}>
                  <PlayDot onClick={() => playFrom(seg.i)} top={8} />
                  <Words words={seg.words} />
                </h2>
              );
            if (seg.kind === "p")
              return (
                <p key={seg.i} data-seg={seg.i} className="fc-seg" style={{ ...segBase, font: "400 19px/1.85 Spectral, serif", color: "var(--reading)" }}>
                  <PlayDot onClick={() => playFrom(seg.i)} top={3} />
                  <Words words={seg.words} />
                </p>
              );
            if (seg.kind === "figure")
              return (
                <figure key={seg.i} data-seg={seg.i} className="fc-seg" style={{ position: "relative", margin: "10px 0 32px -18px", paddingLeft: 16, borderLeft: "2px solid transparent", borderRadius: 4, transition: "border-color .25s ease" }}>
                  <PlayDot onClick={() => playFrom(seg.i)} top={4} />
                  <div
                    style={{
                      position: "relative",
                      aspectRatio: "16/8",
                      borderRadius: 10,
                      overflow: "hidden",
                      border: "1px solid var(--border)",
                      backgroundColor: "#0b0c11",
                      backgroundImage: "linear-gradient(var(--hair) 1px, transparent 1px), linear-gradient(90deg, var(--hair) 1px, transparent 1px)",
                      backgroundSize: "28px 28px",
                    }}
                  >
                    {seg.motif && <Motif kind={seg.motif} color={seg.color} variant="figure" />}
                  </div>
                  <figcaption style={{ font: "300 14px/1.6 'IBM Plex Sans'", color: "var(--text-faint)", marginTop: 12, textAlign: "center" }}>
                    <Words words={seg.words} />
                  </figcaption>
                </figure>
              );
            // formula
            return (
              <div key={seg.i} data-seg={seg.i} className="fc-seg" style={{ position: "relative", background: "var(--bg-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "28px 24px", margin: "10px 0 32px", transition: "box-shadow .25s ease" }}>
                <PlayDot onClick={() => playFrom(seg.i)} top={4} />
                <div data-math="true" style={{ fontSize: 24, color: "var(--text)", textAlign: "center", overflowX: "auto" }}>
                  {seg.tex}
                </div>
              </div>
            );
          })}
        </article>
      </main>

      {/* read-along player bar */}
      <div
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 60,
          background: "color-mix(in srgb, var(--bg) 92%, transparent)",
          backdropFilter: "blur(14px)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "13px 20px", display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={toggle} aria-label="Play or pause" style={{ flex: "none", width: 46, height: 46, borderRadius: "50%", border: "none", background: "var(--primary, var(--blue))", color: "var(--on-accent)", cursor: "pointer", display: "grid", placeItems: "center" }}>
            {playing ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
          <button onClick={restart} aria-label="Restart" className="fc-glassbtn-ring" style={{ flex: "none", width: 40, height: 40, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--bg-2)", color: "var(--text-dim)", cursor: "pointer", display: "grid", placeItems: "center" }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" /></svg>
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 7 }}>
              {playing && (
                <span style={{ display: "inline-flex", alignItems: "flex-end", gap: 2, height: 13 }}>
                  {[0, 0.22, 0.44].map((d) => (
                    <span key={d} style={{ width: 3, height: 13, borderRadius: 2, background: "var(--primary, var(--blue))", transformOrigin: "bottom", animation: `sx-eq .7s ease-in-out infinite ${d}s` }} />
                  ))}
                </span>
              )}
              <span style={{ font: "500 12px/1 'JetBrains Mono'", color: "var(--text-dim)" }}>
                Reading {segDone} / {segCount}
              </span>
            </div>
            <div style={{ height: 4, borderRadius: 3, background: "var(--bg-3)", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: progressPct, background: "var(--primary, var(--blue))", borderRadius: 3, transition: "width .35s ease" }} />
            </div>
          </div>
          <div style={{ flex: "none", display: "flex", gap: 3, background: "var(--bg-3)", padding: 4, borderRadius: 999 }}>
            {RATES.map((x) => {
              const active = (rate || 1) === x.r;
              return (
                <button
                  key={x.r}
                  onClick={() => setRate(x.r)}
                  style={{
                    font: "600 12px/1 'JetBrains Mono'",
                    padding: "7px 9px",
                    borderRadius: 999,
                    border: "none",
                    cursor: "pointer",
                    background: active ? "var(--primary, var(--blue))" : "transparent",
                    color: active ? "var(--on-accent)" : "var(--text-dim)",
                  }}
                >
                  {x.l}
                </button>
              );
            })}
          </div>
          <div style={{ flex: "none", position: "relative" }}>
            <input
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  search((e.target as HTMLInputElement).value);
                }
              }}
              placeholder="Find & jump"
              style={{ width: 144, font: "300 13px/1 'IBM Plex Sans'", padding: "11px 12px 11px 32px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-2)", color: "var(--text)", outline: "none" }}
            />
            <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-faint)" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.5" y2="16.5" />
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
