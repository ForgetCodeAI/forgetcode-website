import renderMathInElement from "katex/contrib/auto-render";

const DELIMITERS = [
  { left: "\\(", right: "\\)", display: false },
  { left: "$$", right: "$$", display: true },
];

/** Render KaTeX inside every [data-math] descendant of `root`. */
export function renderMath(root: HTMLElement | null): void {
  if (!root) return;
  root.querySelectorAll<HTMLElement>("[data-math]").forEach((el) => {
    try {
      renderMathInElement(el, { delimiters: DELIMITERS, throwOnError: false });
    } catch {
      /* ignore malformed TeX */
    }
  });
}
