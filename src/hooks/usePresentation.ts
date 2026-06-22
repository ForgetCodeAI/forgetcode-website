import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, PresStep } from "../types";

export type PStep = {
  i: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  kind: PresStep["kind"];
  title: string;
  sub: string;
  heading: string;
  tex: string;
  lines: { i: number; t: string }[];
  articleLines: { i: number; t: string }[];
  visual?: PresStep["visual"];
  narr: string;
  audioUrl: string;
  dwell: number;
  advance: string;
  label: string;
  kindLabel: string;
};

type Cam = { x: number; y: number; z: number; scale: number; rx: number; ry: number; rz: number };

function camStr(s: Cam): string {
  return `scale(${s.scale}) rotateX(${-s.rx}deg) rotateY(${-s.ry}deg) rotateZ(${-s.rz}deg) translate3d(${-s.x}px,${-s.y}px,${-s.z}px)`;
}

const KIND_LABEL: Record<string, string> = {
  explainer: "Explainer",
  video: "Video",
  text: "Read",
  visual: "Visual",
  formula: "Formula",
};

export function usePresentation(item: CatalogItem) {
  const [presSeg, setPresSeg] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [menu, setMenu] = useState(false);
  const [shorts, setShorts] = useState(false);
  const [reading, setReading] = useState(true);

  const steps: PStep[] = useMemo(() => {
    const raw = item.steps ?? [];
    return raw.map((s, i) => ({
      i,
      x: s.x,
      y: s.y,
      z: s.z ?? 0,
      rx: s.rx ?? 0,
      ry: s.ry ?? 0,
      rz: s.rot ?? 0,
      kind: s.kind,
      title: s.title ?? "",
      sub: s.sub ?? "",
      heading: s.heading ?? "",
      tex: s.tex ?? "",
      lines: (s.lines ?? []).map((t, li) => ({ i: li, t })),
      articleLines: (s.article ?? []).map((t, li) => ({ i: li, t })),
      visual: s.visual,
      narr: s.narr ?? "",
      audioUrl: s.audioUrl ?? "",
      dwell: s.dwell ?? 0,
      advance: s.advance ?? "",
      label: s.title || s.heading || `Scene ${i + 1}`,
      kindLabel: KIND_LABEL[s.kind] ?? "Slide",
    }));
  }, [item]);

  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const presCur = useRef(0);
  const adv = useRef<number | undefined>(undefined);
  const raf = useRef<number | undefined>(undefined);
  const audio = useRef<HTMLAudioElement | null>(null);
  const camAppliedSeg = useRef<number>(-999);
  const camS = useRef<Cam | null>(null);
  const lastShorts = useRef<boolean | undefined>(undefined);
  const lastReading = useRef<boolean | undefined>(undefined);

  const stopTimers = useCallback(() => clearTimeout(adv.current), []);
  const stopAudio = useCallback(() => {
    if (audio.current) {
      try {
        audio.current.pause();
        audio.current.onended = null;
      } catch {
        /* noop */
      }
      audio.current = null;
    }
  }, []);

  const estDwell = useCallback((sc: PStep) => {
    const n = (sc.narr || "").split(/\s+/).filter(Boolean).length || 6;
    return Math.max(2600, n * 360);
  }, []);

  const speakRef = useRef<(k: number) => void>(() => {});
  const goToRef = useRef<(k: number, keepPlaying?: boolean) => void>(() => {});

  const presStop = useCallback(() => {
    stopTimers();
    stopAudio();
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* noop */
      }
    }
    presCur.current = -1;
    setPlaying(false);
  }, [stopTimers, stopAudio]);

  const speak = useCallback(
    (k: number) => {
      const list = stepsRef.current;
      stopTimers();
      stopAudio();
      if (k >= list.length) {
        presStop();
        return;
      }
      presCur.current = k;
      const sc = list[k];
      const advance = sc.advance || (sc.audioUrl ? "audio" : sc.narr ? "audio" : "time");
      if (advance === "manual") return;
      const go = () => {
        if (presCur.current === k && playingRef.current) goToRef.current(k + 1, true);
      };
      if (sc.audioUrl) {
        try {
          const a = new Audio(sc.audioUrl);
          audio.current = a;
          a.onended = go;
          a.play().catch(() => {
            adv.current = window.setTimeout(go, sc.dwell || estDwell(sc));
          });
          return;
        } catch {
          /* noop */
        }
      }
      const SS = window.speechSynthesis;
      if (sc.narr && SS) {
        try {
          SS.cancel();
        } catch {
          /* noop */
        }
        const u = new SpeechSynthesisUtterance(sc.narr);
        u.rate = 1;
        u.onend = go;
        try {
          SS.speak(u);
          return;
        } catch {
          /* noop */
        }
      }
      adv.current = window.setTimeout(go, sc.dwell || estDwell(sc));
    },
    [stopTimers, stopAudio, presStop, estDwell]
  );
  speakRef.current = speak;

  const goTo = useCallback(
    (k: number, keepPlaying?: boolean) => {
      const list = stepsRef.current;
      if (!list.length) return;
      if (k >= list.length) {
        presStop();
        setPresSeg(list.length - 1);
        return;
      }
      if (k < 0) k = 0;
      presCur.current = k;
      setPresSeg(k);
      if (playingRef.current || keepPlaying) setTimeout(() => speakRef.current(k), 0);
    },
    [presStop]
  );
  goToRef.current = goTo;

  const toggle = useCallback(() => {
    if (playingRef.current) {
      stopTimers();
      stopAudio();
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* noop */
        }
      }
      setPlaying(false);
    } else {
      const k = presSeg < 0 ? 0 : presSeg;
      presCur.current = k;
      setPlaying(true);
      setPresSeg(k);
      setTimeout(() => speakRef.current(k), 0);
    }
  }, [presSeg, stopTimers, stopAudio]);

  const next = useCallback(() => goTo((presSeg < 0 ? 0 : presSeg) + 1, playingRef.current), [goTo, presSeg]);
  const prev = useCallback(() => goTo((presSeg < 0 ? 0 : presSeg) - 1, playingRef.current), [goTo, presSeg]);
  const restart = useCallback(() => goTo(0, playingRef.current), [goTo]);

  // ---- DOM sync: position steps + tween the camera ----
  const setCam = (s: Cam) => {
    const cam = document.querySelector<HTMLElement>("[data-pcam]");
    if (cam) cam.style.transform = camStr(s);
  };
  const tweenCam = (from: Cam, to: Cam) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    const dur = 1100;
    const t0 = performance.now();
    const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const lp = (a: number, b: number, e: number) => a + (b - a) * e;
    const keys: (keyof Cam)[] = ["x", "y", "z", "scale", "rx", "ry", "rz"];
    const tick = (now: number) => {
      const cam = document.querySelector<HTMLElement>("[data-pcam]");
      if (!cam) return;
      const p = Math.min(1, (now - t0) / dur);
      const e = ease(p);
      const s = {} as Cam;
      keys.forEach((k) => (s[k] = lp(from[k], to[k], e)));
      cam.style.transform = camStr(s);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const syncDom = useCallback(() => {
    const list = stepsRef.current;
    if (!list.length) return;
    const cam = document.querySelector<HTMLElement>("[data-pcam]");
    if (!cam) return;
    const stage = cam.parentElement as HTMLElement;
    const fixedEl = stage.parentElement as HTMLElement;
    let vw: number;
    let vh: number;
    if (shorts) {
      vh = fixedEl.clientHeight || 720;
      vw = (vh * 9) / 16;
    } else {
      const box = stage.getBoundingClientRect();
      vw = box.width || 1280;
      vh = box.height || 720;
    }
    if (shorts !== lastShorts.current) {
      lastShorts.current = shorts;
      camAppliedSeg.current = -999;
    }
    if (reading !== lastReading.current) {
      lastReading.current = reading;
      camAppliedSeg.current = -999;
    }
    const cap = document.querySelector<HTMLElement>("[data-pcaption]");
    if (cap) {
      cap.style.bottom = shorts ? "13%" : "104px";
      cap.style.maxWidth = shorts ? `${vw - 30}px` : "560px";
    }
    const k = presSeg < 0 ? 0 : presSeg;
    const fits: number[] = [];
    list.forEach((st, idx) => {
      const el = document.querySelector<HTMLElement>(`[data-pstep="${idx}"]`);
      if (!el) {
        fits[idx] = 1;
        return;
      }
      el.style.transform = `translate3d(${st.x}px,${st.y}px,${st.z}px) rotateX(${st.rx}deg) rotateY(${st.ry}deg) rotateZ(${st.rz}deg) translate(-50%,-50%)`;
      el.style.transition = "opacity .9s ease";
      el.style.opacity = idx === k ? "1" : "0.12";
      el.style.pointerEvents = idx === k ? "auto" : "none";
      const w = el.offsetWidth || 900;
      const h = el.offsetHeight || 500;
      const padW = shorts ? 0.995 : 0.9;
      const padH = shorts ? 0.995 : 0.84;
      const capZ = shorts ? 3 : 1.22;
      fits[idx] = Math.max(0.28, Math.min((vw * padW) / w, (vh * padH) / h, capZ));
    });
    const c = list[k] || list[0];
    const to: Cam = { x: c.x, y: c.y, z: c.z, scale: fits[k] || 1, rx: c.rx, ry: c.ry, rz: c.rz };
    if (presSeg !== camAppliedSeg.current) {
      camAppliedSeg.current = presSeg;
      if (camS.current) tweenCam(camS.current, to);
      else setCam(to);
      camS.current = to;
    }
  }, [presSeg, shorts, reading]);

  useLayoutEffect(() => {
    syncDom();
    const onResize = () => {
      camAppliedSeg.current = -999;
      syncDom();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [syncDom]);

  // Stop everything when the presentation unmounts.
  useLayoutEffect(() => {
    return () => {
      stopTimers();
      stopAudio();
      if (raf.current) cancelAnimationFrame(raf.current);
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* noop */
        }
      }
    };
  }, [stopTimers, stopAudio]);

  const pIdx = presSeg < 0 ? 0 : presSeg;
  return {
    steps,
    presSeg,
    pIdx,
    playing,
    menu,
    shorts,
    reading,
    caption: steps[pIdx]?.narr ?? "",
    progress: `${pIdx + 1} / ${steps.length || 1}`,
    prevLabel: steps[pIdx - 1]?.label ?? "Start",
    nextLabel: steps[pIdx + 1]?.label ?? "End",
    toggle,
    next,
    prev,
    restart,
    goTo,
    toggleMenu: () => setMenu((m) => !m),
    closeMenu: () => setMenu(false),
    toggleShorts: () => setShorts((s) => !s),
    toggleReading: () => setReading((r) => !r),
  };
}
