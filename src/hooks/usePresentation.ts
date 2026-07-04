import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, PresStep, PresStepKind } from "../types";

export type PStep = {
  i: number;
  kind: PresStepKind;
  title: string;
  sub: string;
  heading: string;
  tex: string;
  lines: { i: number; t: string }[];
  articleLines: { i: number; t: string }[];
  visual?: PresStep["visual"];
  narr: string;
};

// Relative scroll "weight" per step kind — how much scroll distance it gets
// before handing off to the next step. Everything shares one continuous
// scroll track, so these are ratios, not absolute units.
const WEIGHT: Record<PresStepKind, number> = {
  title: 1.4,
  closing: 1.4,
  text: 1.9,
  formula: 1.8,
  visual: 2.2,
  video: 2.2,
  explainer: 2.3,
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function usePresentation(item: CatalogItem) {
  const steps: PStep[] = useMemo(() => {
    const raw = item.steps ?? [];
    return raw.map((s, i) => ({
      i,
      kind: s.kind,
      title: s.title ?? "",
      sub: s.sub ?? "",
      heading: s.heading ?? "",
      tex: s.tex ?? "",
      lines: (s.lines ?? []).map((t, li) => ({ i: li, t })),
      articleLines: (s.article ?? []).map((t, li) => ({ i: li, t })),
      visual: s.visual,
      narr: s.narr ?? "",
    }));
  }, [item]);

  // Cumulative [start, end] scroll-weight window per step.
  const bounds = useMemo(() => {
    let acc = 0;
    return steps.map((s) => {
      const w = WEIGHT[s.kind] ?? 2;
      const b: [number, number] = [acc, acc + w];
      acc += w;
      return b;
    });
  }, [steps]);
  const totalWeight = bounds.length ? bounds[bounds.length - 1][1] : 1;

  const [activeIdx, setActiveIdx] = useState(0);
  const [localProgress, setLocalProgress] = useState<number[]>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [reading, setReading] = useState(true);

  const activeRef = useRef(0);
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;
  const stageEl = useRef<HTMLElement | null>(null);

  const setStageRef = useCallback((el: HTMLElement | null) => {
    stageEl.current = el;
  }, []);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = stageEl.current;
      if (!el) return;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const scrub = rect.height - vh;
      const overall = scrub > 0 ? clamp01(-rect.top / scrub) : 0;
      const pos = overall * totalWeight;

      const locals: number[] = [];
      let nextActive = activeRef.current;
      let bestDist = Infinity;
      bounds.forEach(([s, e], idx) => {
        locals[idx] = clamp01((pos - s) / (e - s));
        const mid = (s + e) / 2;
        const dist = Math.abs(pos - mid);
        if (dist < bestDist) {
          bestDist = dist;
          nextActive = idx;
        }
      });

      setLocalProgress(locals);
      setOverallProgress(overall);
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActiveIdx(nextActive);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [bounds, totalWeight]);

  // Scrolls to the midpoint of a step's window — fully faded in, centered,
  // and unambiguously "active" — powers arrow-key navigation between steps.
  const goToStep = useCallback(
    (idx: number) => {
      const list = boundsRef.current;
      const el = stageEl.current;
      if (!el || idx < 0 || idx >= list.length) return;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const scrub = Math.max(0, rect.height - vh);
      const stageDocTop = window.scrollY + rect.top;
      const [s, e] = list[idx];
      const frac = (s + e) / 2 / totalWeight;
      window.scrollTo({ top: stageDocTop + frac * scrub, behavior: "smooth" });
    },
    [totalWeight]
  );

  const nextStep = useCallback(() => goToStep(activeRef.current + 1), [goToStep]);
  const prevStep = useCallback(() => goToStep(activeRef.current - 1), [goToStep]);

  return {
    steps,
    activeIdx,
    localProgress,
    overallProgress,
    totalWeight,
    reading,
    caption: steps[activeIdx]?.narr ?? "",
    progress: `${activeIdx + 1} / ${steps.length || 1}`,
    setStageRef,
    nextStep,
    prevStep,
    toggleReading: () => setReading((r) => !r),
  };
}
