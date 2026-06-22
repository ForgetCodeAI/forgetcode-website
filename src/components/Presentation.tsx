import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";
import { usePresentation, type PStep } from "../hooks/usePresentation";
import { renderMath } from "../lib/math";
import { GridVisual, VectorVisual, SplitVisual, ShearVisual } from "./PresentationVisuals";

const stepBase: CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  transformOrigin: "0 0",
  transformStyle: "preserve-3d",
  backfaceVisibility: "hidden",
  opacity: 0,
};

function PlayingChrome({ color }: { color: string }) {
  return (
    <>
      <span style={{ position: "absolute", left: 16, top: 14, display: "inline-flex", alignItems: "center", gap: 8, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".1em", color: "#fff", background: "rgba(11,12,17,.6)", padding: "6px 10px", borderRadius: 5, backdropFilter: "blur(4px)" }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#FC6255", animation: "sx-blink 1.4s ease-in-out infinite" }} />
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

function ShortsHeading({ heading }: { heading: string }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 3, padding: "28px 24px 44px", background: "linear-gradient(rgba(11,12,17,.82), transparent)", pointerEvents: "none" }}>
      <h2 style={{ font: "600 40px/1.14 Spectral, serif", color: "#fff", textWrap: "balance" } as CSSProperties}>{heading}</h2>
    </div>
  );
}

type SizeVars = {
  titleW: string; titleFs: string; textW: string; textFs: string; textLh: string;
  closeW: string; closeFs: string; vidW: string; vidH: string; visW: string; visH: string;
  frameBorder: string; frameRadius: string; frameShadow: string;
};

function StepContent({
  st, color, shorts, reading, sv,
}: { st: PStep; color: string; shorts: boolean; reading: boolean; sv: SizeVars }) {
  const presFull = !shorts;
  const presReadingShow = !shorts && reading;
  const frame = (w: string, h: string): CSSProperties => ({
    position: "relative", width: w, height: h, borderRadius: sv.frameRadius, overflow: "hidden",
    border: sv.frameBorder, backgroundColor: "#0b0c11",
    backgroundImage: "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
    backgroundSize: "50px 50px", boxShadow: sv.frameShadow,
  });

  switch (st.kind) {
    case "title":
      return (
        <div style={{ width: sv.titleW, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9, font: "600 13px/1 'JetBrains Mono'", letterSpacing: ".14em", textTransform: "uppercase", color: color, marginBottom: 24 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
            Forget Code · Universal explainer
          </span>
          <h2 style={{ font: "600 56px/1.07 Spectral, serif", fontSize: sv.titleFs, color: "#ECEDF1", letterSpacing: "-.02em", marginBottom: 20, textWrap: "balance" } as CSSProperties}>{st.title}</h2>
          <p style={{ font: "300 22px/1.5 'IBM Plex Sans'", color: "#A7AEBD", maxWidth: "22em" }}>{st.sub}</p>
        </div>
      );
    case "text":
      return (
        <div style={{ width: sv.textW, padding: 8 }}>
          {st.heading && <h3 style={{ font: "600 13px/1 'JetBrains Mono'", letterSpacing: ".14em", textTransform: "uppercase", color: color, marginBottom: 22 }}>{st.heading}</h3>}
          {st.lines.map((ln) => (
            <p key={ln.i} style={{ font: "400 26px/1.55 Spectral, serif", fontSize: sv.textFs, lineHeight: sv.textLh, color: "#ECEDF1", marginBottom: 18, textWrap: "pretty" } as CSSProperties}>{ln.t}</p>
          ))}
        </div>
      );
    case "formula":
      return (
        <div style={{ width: 760, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "#ECEDF1", marginBottom: 34 }}>{st.heading}</h3>
          <div data-math="true" style={{ fontSize: 32, color: "#ECEDF1", marginBottom: 28 }}>{st.tex}</div>
          <p style={{ font: "300 18px/1.5 'IBM Plex Sans'", color: "#A7AEBD", maxWidth: "28em" }}>{st.sub}</p>
        </div>
      );
    case "closing":
      return (
        <div style={{ width: sv.closeW, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: 8 }}>
          <span style={{ display: "grid", placeItems: "center", width: 56, height: 56, borderRadius: "50%", border: `2px solid ${color}`, color: color, marginBottom: 26 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </span>
          <h2 style={{ font: "600 48px/1.1 Spectral, serif", fontSize: sv.closeFs, color: "#ECEDF1", letterSpacing: "-.02em", marginBottom: 16, textWrap: "balance" } as CSSProperties}>{st.title}</h2>
          <p style={{ font: "300 21px/1.5 'IBM Plex Sans'", color: "#A7AEBD", maxWidth: "24em" }}>{st.sub}</p>
        </div>
      );
    case "visual":
      return (
        <div style={{ width: sv.visW, display: "flex", flexDirection: "column", gap: 18 }}>
          {presFull && (
            <div>
              <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "#ECEDF1", marginBottom: 8 }}>{st.heading}</h3>
              {st.lines.map((ln) => (
                <p key={ln.i} style={{ font: "300 16px/1.55 'IBM Plex Sans'", color: "#A7AEBD" }}>{ln.t}</p>
              ))}
            </div>
          )}
          <div style={frame(sv.visW, sv.visH)}>
            {shorts && <ShortsHeading heading={st.heading} />}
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
            <h3 style={{ font: "600 30px/1.2 Spectral, serif", color: "#ECEDF1", marginBottom: 8 }}>{st.heading}</h3>
            {st.lines.map((ln) => (
              <p key={ln.i} style={{ font: "300 16px/1.55 'IBM Plex Sans'", color: "#A7AEBD" }}>{ln.t}</p>
            ))}
          </div>
          <div style={frame("900px", "506px")}>
            <ShearVisual />
            <PlayingChrome color={color} />
          </div>
        </div>
      );
    case "explainer":
      return (
        <div style={{ width: sv.vidW, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={frame(sv.vidW, sv.vidH)}>
            {shorts && <ShortsHeading heading={st.heading} />}
            <ShearVisual />
            <PlayingChrome color={color} />
          </div>
          {presReadingShow && (
            <div style={{ width: 840, borderTop: "1px solid #23262f", paddingTop: 16 }}>
              <h3 style={{ font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".12em", textTransform: "uppercase", color: color, marginBottom: 12 }}>{st.heading}</h3>
              {st.articleLines.map((ln) => (
                <p key={ln.i} style={{ font: "400 18px/1.6 Spectral, serif", color: "#D7DBE3", marginBottom: 12, textWrap: "pretty" } as CSSProperties}>{ln.t}</p>
              ))}
            </div>
          )}
        </div>
      );
    default:
      return null;
  }
}

const glassBtn: CSSProperties = {
  flex: "none", borderRadius: "50%", border: "1px solid rgba(255,255,255,.18)",
  background: "rgba(11,12,17,.5)", color: "#fff", cursor: "pointer", display: "grid", placeItems: "center",
};

export default function Presentation({
  item, primary, goHome,
}: { item: CatalogItem; primary: string; goHome: () => void }) {
  const p = usePresentation(item);
  const rootRef = useRef<HTMLDivElement>(null);
  const accent = primary || "var(--purple)";

  useEffect(() => {
    renderMath(rootRef.current);
  }, [item.id]);

  const sv: SizeVars = {
    titleW: p.shorts ? "400px" : "880px", titleFs: p.shorts ? "52px" : "56px",
    textW: p.shorts ? "380px" : "720px", textFs: p.shorts ? "34px" : "26px", textLh: p.shorts ? "1.4" : "1.55",
    closeW: p.shorts ? "400px" : "800px", closeFs: p.shorts ? "42px" : "48px",
    vidW: p.shorts ? "480px" : "840px", vidH: p.shorts ? "852px" : "400px",
    visW: p.shorts ? "480px" : "900px", visH: p.shorts ? "852px" : "500px",
    frameBorder: p.shorts ? "none" : "1px solid #2a2e3a",
    frameRadius: p.shorts ? "0px" : "16px",
    frameShadow: p.shorts ? "none" : "0 30px 70px rgba(0,0,0,.5)",
  };

  return (
    <div ref={rootRef} style={{ position: "fixed", inset: 0, zIndex: 100, background: "#0b0c11", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", inset: 0, perspective: "1700px", perspectiveOrigin: "50% 46%",
          backgroundImage: "radial-gradient(circle at 50% 38%, rgba(199,125,255,.08), transparent 58%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "auto, 64px 64px, 64px 64px",
        }}
      >
        <div data-pcam style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transformOrigin: "0 0", transformStyle: "preserve-3d", willChange: "transform" }}>
          {p.steps.map((st) => (
            <div key={st.i} data-pstep={st.i} style={stepBase}>
              <StepContent st={st} color={item.color} shorts={p.shorts} reading={p.reading} sv={sv} />
            </div>
          ))}
        </div>
      </div>

      {/* 9:16 letterbox bars */}
      {p.shorts && (
        <>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "calc((100vw - 56.25vh) / 2)", zIndex: 4, background: "#0b0c11", borderRight: "1px solid #23262f" }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "calc((100vw - 56.25vh) / 2)", zIndex: 4, background: "#0b0c11", borderLeft: "1px solid #23262f" }} />
        </>
      )}

      {/* caption */}
      <div data-pcaption style={{ position: "absolute", left: "50%", bottom: 104, transform: "translateX(-50%)", maxWidth: 560, zIndex: 6, display: "flex", justifyContent: "center", pointerEvents: "none", padding: "0 18px" }}>
        <p style={{ textAlign: "center", font: "300 13.5px/1.5 'IBM Plex Sans'", color: "rgba(255,255,255,.92)", background: "rgba(11,12,17,.5)", padding: "8px 14px", borderRadius: 8, backdropFilter: "blur(6px)", border: "1px solid rgba(255,255,255,.07)" }}>
          {p.caption}
        </p>
      </div>

      {/* top bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 6, padding: "20px 26px", display: "flex", alignItems: "center", gap: 16, background: "linear-gradient(rgba(11,12,17,.72), transparent)" }}>
        <button onClick={goHome} aria-label="Close" className="fc-glassbtn" style={{ ...glassBtn, width: 40, height: 40, backdropFilter: "blur(6px)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
        {!p.shorts && (
          <>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".08em", textTransform: "uppercase", color: "rgba(255,255,255,.66)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: item.color }} />
              {item.topic}
            </span>
            <span style={{ font: "600 16px/1 Spectral, serif", color: "#fff" }}>{item.title}</span>
          </>
        )}
        <span style={{ marginLeft: "auto" }} />
        {!p.shorts && <span style={{ font: "500 13px/1 'JetBrains Mono'", color: "rgba(255,255,255,.6)" }}>Step {p.progress}</span>}
        {!p.shorts && (
          <button onClick={p.toggleReading} aria-label="Toggle reading panel" title="Reading panel" className="fc-glassbtn-ring" style={{ flex: "none", height: 34, padding: "0 13px", borderRadius: 999, border: "1px solid rgba(255,255,255,.22)", background: p.reading ? "rgba(199,125,255,.22)" : "rgba(11,12,17,.5)", color: "#fff", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".06em", backdropFilter: "blur(6px)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3z" /><path d="M21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" /></svg>
            Read
          </button>
        )}
        <button onClick={p.toggleShorts} aria-label="Toggle vertical mode" title="Vertical (Shorts) mode" className="fc-glassbtn" style={{ flex: "none", height: 34, padding: "0 13px", borderRadius: 999, border: "1px solid rgba(255,255,255,.22)", background: "rgba(11,12,17,.5)", color: "#fff", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, font: "600 11px/1 'JetBrains Mono'", letterSpacing: ".06em", backdropFilter: "blur(6px)" }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="3" width="10" height="18" rx="2" /></svg>
          9:16
        </button>
      </div>

      {/* side arrows */}
      {!p.shorts && (
        <>
          <button onClick={p.prev} aria-label="Previous" title={p.prevLabel} className="fc-glassbtn" style={{ ...glassBtn, position: "absolute", left: 22, top: "50%", transform: "translateY(-50%)", zIndex: 6, width: 46, height: 46, border: "1px solid rgba(255,255,255,.2)", backdropFilter: "blur(6px)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <button onClick={p.next} aria-label="Next" title={p.nextLabel} className="fc-glassbtn" style={{ ...glassBtn, position: "absolute", right: 22, top: "50%", transform: "translateY(-50%)", zIndex: 6, width: 46, height: 46, border: "1px solid rgba(255,255,255,.2)", backdropFilter: "blur(6px)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
          </button>
        </>
      )}

      {/* controls */}
      <div style={{ position: "absolute", bottom: 26, left: "50%", transform: "translateX(-50%)", zIndex: 6, display: "flex", alignItems: "center", gap: 16, padding: "11px 18px", borderRadius: 999, background: "rgba(20,22,30,.72)", border: "1px solid rgba(255,255,255,.1)", backdropFilter: "blur(12px)" }}>
        <button onClick={p.toggle} style={{ flex: "none", width: 46, height: 46, borderRadius: "50%", border: "none", background: accent, color: "var(--on-accent)", cursor: "pointer", display: "grid", placeItems: "center" }}>
          {p.playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
        <button onClick={p.restart} aria-label="Restart" className="fc-glassbtn-ring" style={{ flex: "none", width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,.18)", background: "transparent", color: "rgba(255,255,255,.8)", cursor: "pointer", display: "grid", placeItems: "center" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" /></svg>
        </button>
        <button onClick={p.toggleMenu} aria-label="All scenes" title="All scenes" className="fc-glassbtn-ring" style={{ flex: "none", width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,.18)", background: "transparent", color: "rgba(255,255,255,.8)", cursor: "pointer", display: "grid", placeItems: "center" }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="20" y2="12" /><line x1="8" y1="18" x2="20" y2="18" /><circle cx="3.5" cy="6" r="1.2" /><circle cx="3.5" cy="12" r="1.2" /><circle cx="3.5" cy="18" r="1.2" /></svg>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {p.steps.map((st) => {
            const active = st.i === p.pIdx;
            return (
              <span key={st.i} className="fc-presdot" style={{ position: "relative", display: "flex" }}>
                <span style={{ position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", font: "400 11px/1 'IBM Plex Sans'", color: "#fff", background: "rgba(11,12,17,.94)", border: "1px solid rgba(255,255,255,.12)", padding: "6px 9px", borderRadius: 6, opacity: "var(--tip, 0)", pointerEvents: "none", transition: "opacity .12s ease" }}>{st.label}</span>
                <button onClick={() => p.goTo(st.i, p.playing)} aria-label="Go to step" style={{ height: 9, width: active ? 30 : 10, border: "none", borderRadius: 999, cursor: "pointer", padding: 0, background: active ? accent : "rgba(255,255,255,.28)", transition: "width .25s ease, background .25s ease" }} />
              </span>
            );
          })}
        </div>
      </div>

      {/* scene list menu */}
      {p.menu && (
        <>
          <div onClick={p.closeMenu} style={{ position: "absolute", inset: 0, zIndex: 8, background: "rgba(8,9,12,.62)", backdropFilter: "blur(3px)" }} />
          <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 9, width: 540, maxWidth: "90vw", maxHeight: "76vh", overflow: "auto", background: "#13151c", border: "1px solid #2a2e3a", borderRadius: 16, padding: 18, boxShadow: "0 40px 100px rgba(0,0,0,.6)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, padding: "0 4px" }}>
              <span style={{ font: "600 12px/1 'JetBrains Mono'", letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(255,255,255,.55)" }}>Jump to a scene</span>
              <button onClick={p.closeMenu} aria-label="Close" className="fc-glassbtn-ring" style={{ width: 30, height: 30, borderRadius: "50%", border: "none", background: "transparent", color: "rgba(255,255,255,.7)", cursor: "pointer", display: "grid", placeItems: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {p.steps.map((st) => {
                const active = st.i === p.pIdx;
                return (
                  <button
                    key={st.i}
                    onClick={() => { p.goTo(st.i, p.playing); p.closeMenu(); }}
                    className="fc-outline"
                    style={{ display: "flex", alignItems: "center", gap: 14, textAlign: "left", padding: "12px 14px", borderRadius: 10, border: `1px solid ${active ? accent : "rgba(255,255,255,.08)"}`, background: active ? "rgba(199,125,255,.14)" : "transparent", cursor: "pointer", font: "inherit" }}
                  >
                    <span style={{ font: "600 13px/1 'JetBrains Mono'", color: "rgba(255,255,255,.42)", minWidth: 22 }}>{st.i + 1}</span>
                    <span style={{ flex: 1, font: "400 15px/1.3 'IBM Plex Sans'", color: "#ECEDF1" }}>{st.label}</span>
                    <span style={{ font: "600 10px/1 'JetBrains Mono'", letterSpacing: ".08em", textTransform: "uppercase", color: "rgba(255,255,255,.5)", border: "1px solid rgba(255,255,255,.14)", padding: "4px 7px", borderRadius: 999 }}>{st.kindLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
