# ForgetCode

Visual explainers for the concepts behind the code — a React port of the
"ForgetCode" design-canvas prototype. Built with **Vite + React + TypeScript**,
KaTeX for math, and the Web Speech API for read-along narration.

## Views

- **Home** — hero, filterable explainer grid, topics, series band.
- **Watch** — animated player, chapters, "up next" sidebar.
- **Article** — read-along narration that highlights each word as it speaks,
  with playback-rate control and find-and-jump.
- **Presentation** — a 3D zooming canvas (prezi-style) with a vertical "9:16"
  shorts mode, a reading panel, and a scene jump menu.

Theme (dark/light) and accent color are configurable at the top of
[`src/App.tsx`](src/App.tsx).

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build
```

## Deploy to Vercel

The repo is a zero-config Vite app. Either import it in the Vercel dashboard or:

```bash
npm i -g vercel
vercel        # preview deploy
vercel --prod # production deploy
```

Vercel auto-detects Vite (build: `npm run build`, output: `dist`).
[`vercel.json`](vercel.json) rewrites all routes to `/` for the SPA.

## Notes

- Narration uses the browser's `speechSynthesis`; where it is unavailable the
  app falls back to a timed word-by-word highlighter.
- The bundled `Forgetcode.com redesign/` folder is the original design export
  and is not part of the build.
