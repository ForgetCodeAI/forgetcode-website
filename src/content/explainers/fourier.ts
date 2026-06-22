import type { CatalogItem } from "../../types";

export const fourier: CatalogItem = {
  id: "fourier",
  title: "But what is the Fourier Transform?",
  topic: "Calculus",
  color: "#FFD86E",
  motif: "wave",
  duration: "28:14",
  views: "412K",
  date: "Mar 2025",
  desc: "We build the Fourier transform one idea at a time. Start by winding a signal around a circle at some frequency, track its center of mass, and watch how the magnitude spikes exactly when the winding frequency matches a frequency hiding in the signal.",
  formula: "\\(\\hat f(\\xi)=\\displaystyle\\int_{-\\infty}^{\\infty} f(x)\\,e^{-2\\pi i x\\xi}\\,dx\\)",
  note: "The integral measures the center of mass of the signal wound around the complex plane at frequency \\(\\xi\\). When that frequency is present, the winding stops cancelling and the average drifts away from the origin.",
  chapters: [
    { t: "0:00", label: "A signal is a sum of pure tones" },
    { t: "3:22", label: "Winding around a circle" },
    { t: "9:10", label: "The center of mass" },
    { t: "15:48", label: "Reading the spikes" },
    { t: "23:05", label: "The formula, assembled" },
  ],
};
