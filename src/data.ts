import type { Accent } from "./types";

// Theme accent options (config, not content).
export const ACCENT_MAP: Record<Accent, string> = {
  blue: "#58C4DD",
  teal: "#5CD0B3",
  yellow: "#FFD86E",
  purple: "#C77DFF",
  red: "#FC6255",
  green: "#83C167",
};

// Content lives under src/content/ — one file per explainer.
export {
  CATALOG,
  TOPICS,
  FEATURED_ID,
  DEFAULT_WATCH_ID,
  DEFAULT_ARTICLE_ID,
  DEFAULT_PRESENTATION_ID,
} from "./content";
