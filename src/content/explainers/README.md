# Authoring explainers

Each file here is one explainer, exporting a typed `CatalogItem`. To add a new
one:

1. **Copy an existing file** that matches the type you want:
   - `fourier.ts` / `neural-network.ts` — **video** (no `type` field)
   - `gradient-descent.ts` / `eigenvectors.ts` — **article** (`type: "article"`)
   - `linear-transformations.ts` — **presentation** (`type: "presentation"`)
2. Give it a **unique `id`** (lowercase, no spaces). The id is how the app
   references it.
3. Fill in the fields, then register it in [`../index.ts`](../index.ts): add an
   `import` and drop it into the `CATALOG` array. Its position in that array is
   where it appears in the home grid.

That's it — no other file needs to change.

## Fields

| Field | Applies to | Notes |
|-------|-----------|-------|
| `id` | all | Unique slug. |
| `type` | all | Omit (or `"video"`) for video, `"article"`, or `"presentation"`. |
| `title`, `topic`, `desc` | all | `topic` ideally matches a chip in `../topics.ts`. |
| `color` | all | Accent hex used for the motif + tags. Pick from the palette below. |
| `motif` | all | Thumbnail art: `"wave"`, `"graph"`, or `"matrix"`. |
| `duration`, `views`, `date` | all | Display strings (e.g. `"19:02"`, `"412K"`, `"Mar 2025"`). |
| `readTime` | article | e.g. `"9 min"`; shown as the card badge. |
| `formula`, `note` | video/article | KaTeX in `\( … \)`. Rendered in the "key idea" box. |
| `chapters` | video | `{ t, label }[]` timestamp list. |
| `body` | article | Segment list — see below. If omitted, a body is auto-synthesized from `desc` + `formula`. |
| `steps` | presentation | Scene list — see below. |

## Palette (the brand accents)

`#58C4DD` blue · `#5CD0B3` teal · `#FFD86E` yellow · `#C77DFF` purple ·
`#FC6255` red · `#83C167` green

## Article `body` segments

Ordered array; each item is one of:

- `{ kind: "lead", text }` — opening paragraph (larger).
- `{ kind: "h2", text }` — section heading.
- `{ kind: "p", text }` — paragraph.
- `{ kind: "figure", motif, color, text }` — animated motif + caption.
- `{ kind: "formula", tex, text }` — KaTeX block (`text` is what narration reads).

The read-along narrator speaks each segment's text and highlights it word by word.

## Presentation `steps`

Each step sits at a 3D position (`x`, `y`, `z`, plus optional `rot`/`rx`/`ry`)
that the camera flies between. `narr` is spoken aloud (or set `audioUrl` for a
real clip). Step kinds: `title`, `text`, `visual` (`visual: "grid" | "vector" |
"split"`), `explainer`, `formula`, `video`, `closing`. Copy
`linear-transformations.ts` and adjust.

## Wiring notes

- The four "special" ids (featured hero + view defaults) live at the bottom of
  [`../index.ts`](../index.ts). Point them at different explainers there.
- The home **hero headline is bespoke** in `src/components/Home.tsx` (the styled
  italic "is"). If you change `FEATURED_ID`, update that copy too.
