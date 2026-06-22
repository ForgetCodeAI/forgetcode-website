export type Motif = "wave" | "graph" | "matrix";
export type ItemType = "video" | "article" | "presentation";

export type Chapter = { t: string; label: string };

export type BodySegment =
  | { kind: "lead"; text: string }
  | { kind: "h2"; text: string }
  | { kind: "p"; text: string }
  | { kind: "figure"; motif?: Motif; color?: string; text: string }
  | { kind: "formula"; tex: string; text: string };

export type PresStepKind =
  | "title"
  | "text"
  | "visual"
  | "explainer"
  | "formula"
  | "video"
  | "closing";

export type PresStep = {
  kind: PresStepKind;
  x: number;
  y: number;
  z?: number;
  rot?: number;
  rx?: number;
  ry?: number;
  title?: string;
  sub?: string;
  heading?: string;
  tex?: string;
  lines?: string[];
  article?: string[];
  visual?: "grid" | "vector" | "transform" | "split";
  narr?: string;
  audioUrl?: string;
  dwell?: number;
  advance?: "audio" | "time" | "manual";
};

export type CatalogItem = {
  id: string;
  type?: ItemType;
  title: string;
  topic: string;
  color: string;
  motif: Motif;
  duration: string;
  readTime?: string;
  views: string;
  date: string;
  desc: string;
  formula?: string;
  note?: string;
  body?: BodySegment[];
  chapters?: Chapter[];
  steps?: PresStep[];
};

export type Topic = { name: string; color: string; count: string };
export type Theme = "dark" | "light";
export type Accent = "blue" | "teal" | "yellow" | "purple" | "red" | "green";
export type FilterKey = "all" | "video" | "article" | "presentation";
export type View = "home" | "watch" | "article" | "presentation";
