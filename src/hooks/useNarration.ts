import { useCallback, useEffect, useRef, useState } from "react";

export type NarrSeg = {
  i: number;
  kind: string;
  text: string;
  words: { i: number; t: string }[];
};

/**
 * Read-along narration engine ported from the original design prototype.
 * Drives Web Speech synthesis when available and falls back to a timed
 * word-by-word highlighter otherwise. DOM is queried inside `containerRef`.
 */
export function useNarration(segs: NarrSeg[], containerRef: React.RefObject<HTMLElement>) {
  const [artSeg, setArtSeg] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(1);

  // Mutable instance state (mirrors the prototype's instance fields).
  const segsRef = useRef(segs);
  const playingRef = useRef(playing);
  const rateRef = useRef(rate);
  const curSeg = useRef(-1);
  const wordIdx = useRef(0);
  const boundaryFired = useRef(false);
  const hasSS = useRef(false);
  const wt = useRef<number | undefined>(undefined);
  const adv = useRef<number | undefined>(undefined);
  const wd = useRef<number | undefined>(undefined);

  segsRef.current = segs;
  playingRef.current = playing;
  rateRef.current = rate;

  const root = () => containerRef.current ?? document;

  const stopTimers = useCallback(() => {
    clearTimeout(wt.current);
    clearTimeout(adv.current);
    clearTimeout(wd.current);
  }, []);

  const scrollTo = useCallback((i: number) => {
    const el = root().querySelector(`[data-seg="${i}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const top = window.scrollY + r.top - window.innerHeight * 0.4;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, []);

  const highlightWord = useCallback((i: number, idx: number) => {
    root()
      .querySelectorAll<HTMLElement>("[data-seg] [data-w]")
      .forEach((w) => {
        w.style.background = "";
        w.style.boxShadow = "";
      });
    const cont = root().querySelector(`[data-seg="${i}"]`);
    if (!cont) return;
    const w = cont.querySelector<HTMLElement>(`[data-w="${idx}"]`);
    if (w) {
      w.style.background = "var(--hl)";
      w.style.borderRadius = "3px";
      w.style.boxShadow = "0 0 0 3px var(--hl)";
    }
  }, []);

  const applyFocus = useCallback((i: number) => {
    root()
      .querySelectorAll<HTMLElement>("[data-seg]")
      .forEach((el) => {
        const active = +(el.dataset.seg ?? "-1") === i;
        if (el.tagName === "DIV") {
          el.style.boxShadow = active ? "0 0 0 1.5px var(--primary, var(--blue))" : "";
        } else {
          el.style.background = active ? "var(--hl-bg)" : "";
          el.style.borderLeftColor = active ? "var(--primary, var(--blue))" : "transparent";
        }
      });
  }, []);

  const clearArtStyles = useCallback(() => {
    root()
      .querySelectorAll<HTMLElement>("[data-seg]")
      .forEach((el) => {
        if (el.tagName === "DIV") el.style.boxShadow = "";
        else {
          el.style.background = "";
          el.style.borderLeftColor = "transparent";
        }
      });
    root()
      .querySelectorAll<HTMLElement>("[data-w]")
      .forEach((w) => {
        w.style.background = "";
        w.style.boxShadow = "";
      });
  }, []);

  const syncWord = useCallback(
    (i: number, charIndex: number) => {
      const seg = segsRef.current[i];
      if (!seg || !seg.words.length) return;
      let acc = 0;
      let idx = 0;
      for (let k = 0; k < seg.words.length; k++) {
        const wlen = seg.words[k].t.length + 1;
        if (charIndex < acc + wlen) {
          idx = k;
          break;
        }
        acc += wlen;
        idx = k;
      }
      wordIdx.current = idx + 1;
      highlightWord(i, idx);
    },
    [highlightWord]
  );

  // forward declaration via ref so callbacks can call speakSeg recursively
  const speakSegRef = useRef<(i: number) => void>(() => {});

  const startWordTimer = useCallback(
    (i: number, advanceWhenDone: boolean) => {
      const seg = segsRef.current[i];
      const words = seg ? seg.words : [];
      const r = rateRef.current || 1;
      const per = Math.max(140, 310 / r);
      if (!words.length) {
        if (advanceWhenDone)
          adv.current = window.setTimeout(() => {
            if (curSeg.current === i && playingRef.current) speakSegRef.current(i + 1);
          }, 1500 / r);
        return;
      }
      const tick = () => {
        if (curSeg.current !== i || !playingRef.current) return;
        highlightWord(i, wordIdx.current);
        wordIdx.current++;
        if (wordIdx.current < words.length) wt.current = window.setTimeout(tick, per);
        else if (advanceWhenDone)
          adv.current = window.setTimeout(() => {
            if (curSeg.current === i && playingRef.current) speakSegRef.current(i + 1);
          }, 520 / r);
      };
      wt.current = window.setTimeout(tick, per * 0.25);
    },
    [highlightWord]
  );

  const stop = useCallback(() => {
    stopTimers();
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* noop */
      }
    }
    curSeg.current = -1;
    wordIdx.current = 0;
    boundaryFired.current = false;
    setPlaying(false);
    setArtSeg(-1);
  }, [stopTimers]);

  const speakSeg = useCallback(
    (i: number) => {
      const list = segsRef.current;
      stopTimers();
      if (i >= list.length) {
        stop();
        return;
      }
      curSeg.current = i;
      wordIdx.current = 0;
      boundaryFired.current = false;
      setArtSeg(i);
      const seg = list[i];
      const text = seg.text || "";
      const SS = window.speechSynthesis;
      hasSS.current = !!SS;
      if (SS && text) {
        try {
          SS.cancel();
        } catch {
          /* noop */
        }
        const u = new SpeechSynthesisUtterance(text);
        u.rate = rateRef.current || 1;
        u.onboundary = (e) => {
          if (typeof e.charIndex === "number") {
            boundaryFired.current = true;
            syncWord(i, e.charIndex);
          }
        };
        u.onend = () => {
          if (curSeg.current === i && playingRef.current) speakSeg(i + 1);
        };
        try {
          SS.speak(u);
        } catch {
          /* noop */
        }
        wd.current = window.setTimeout(() => {
          if (!boundaryFired.current && curSeg.current === i && playingRef.current)
            startWordTimer(i, false);
        }, 950);
      } else {
        startWordTimer(i, true);
      }
    },
    [stopTimers, stop, syncWord, startWordTimer]
  );
  speakSegRef.current = speakSeg;

  const playFrom = useCallback(
    (i: number) => {
      stopTimers();
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* noop */
        }
      }
      curSeg.current = i;
      setPlaying(true);
      setTimeout(() => speakSeg(i), 0);
    },
    [stopTimers, speakSeg]
  );

  const pause = useCallback(() => {
    stopTimers();
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.pause();
      } catch {
        /* noop */
      }
    }
    setPlaying(false);
  }, [stopTimers]);

  const resume = useCallback(() => {
    setPlaying(true);
    if (hasSS.current && window.speechSynthesis) {
      try {
        window.speechSynthesis.resume();
      } catch {
        /* noop */
      }
      if (!boundaryFired.current) startWordTimer(curSeg.current, false);
    } else {
      speakSeg(curSeg.current < 0 ? 0 : curSeg.current);
    }
  }, [startWordTimer, speakSeg]);

  const toggle = useCallback(() => {
    if (playingRef.current) pause();
    else if (curSeg.current < 0) playFrom(0);
    else resume();
  }, [pause, playFrom, resume]);

  const setRate = useCallback(
    (r: number) => {
      const wasPlaying = playingRef.current;
      const seg = curSeg.current;
      setRateState(r);
      rateRef.current = r;
      if (wasPlaying && seg >= 0) playFrom(seg);
    },
    [playFrom]
  );

  const search = useCallback(
    (q: string) => {
      if (!q) return;
      const needle = q.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!needle) return;
      const ws = root().querySelectorAll<HTMLElement>("[data-seg] [data-w]");
      for (const w of ws) {
        const t = (w.textContent || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (t && t.indexOf(needle) !== -1) {
          const cont = w.closest<HTMLElement>("[data-seg]");
          if (cont) playFrom(+(cont.dataset.seg ?? "0"));
          return;
        }
      }
    },
    [playFrom]
  );

  // Apply focus / scroll when the active segment changes.
  useEffect(() => {
    if (artSeg >= 0) {
      applyFocus(artSeg);
      scrollTo(artSeg);
      highlightWord(artSeg, Math.max(0, wordIdx.current - 1));
    } else {
      clearArtStyles();
    }
  }, [artSeg, applyFocus, scrollTo, highlightWord, clearArtStyles]);

  // Stop everything on unmount.
  useEffect(() => stop, [stop]);

  return { artSeg, playing, rate, toggle, playFrom, setRate, restart: () => playFrom(0), search };
}
