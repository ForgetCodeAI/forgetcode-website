import type { CatalogItem } from "../../types";

export const riemann: CatalogItem = {
  id: "riemann",
  title: "The Riemann Hypothesis",
  topic: "Number Theory",
  color: "#83C167",
  motif: "wave",
  duration: "31:20",
  views: "2.1M",
  date: "Nov 2024",
  desc: "The most famous open problem in mathematics, approached visually. We extend the zeta function into the complex plane, hunt for its zeros, and see why their alignment would pin down the primes.",
  formula: "\\(\\zeta(s)=\\displaystyle\\sum_{n=1}^{\\infty} \\frac{1}{n^{s}}\\)",
  note: "The hypothesis claims every non-trivial zero of \\(\\zeta(s)\\) has real part exactly \\(\\tfrac{1}{2}\\). If true, it tightly controls how the prime numbers are distributed.",
  chapters: [
    { t: "0:00", label: "A sum over the integers" },
    { t: "5:40", label: "Analytic continuation" },
    { t: "13:00", label: "The critical strip" },
    { t: "21:15", label: "Zeros and the primes" },
  ],
};
