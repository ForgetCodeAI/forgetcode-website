import type { CatalogItem } from "../../types";

export const bezier: CatalogItem = {
  id: "bezier",
  type: "article",
  title: "Bézier Curves, Explained",
  topic: "Graphics",
  color: "#FFD86E",
  motif: "wave",
  duration: "5 min",
  readTime: "5 min",
  views: "377K",
  date: "Sep 2024",
  desc: "Every font glyph and vector path is built from these. We unfold de Casteljau’s algorithm as nested linear interpolations and watch a smooth curve emerge from straight lines.",
  formula: "\\(B(t)=\\displaystyle\\sum_{i=0}^{n}\\binom{n}{i}(1-t)^{\\,n-i}t^{\\,i}P_i\\)",
  note: "The curve is a weighted blend of its control points \\(P_i\\), with the weights given by the Bernstein polynomials. As \\(t\\) sweeps from 0 to 1, the blend traces the smooth path.",
  chapters: [
    { t: "0:00", label: "Lines between lines" },
    { t: "3:15", label: "de Casteljau’s algorithm" },
    { t: "7:00", label: "The Bernstein form" },
    { t: "10:20", label: "Why designers love them" },
  ],
};
