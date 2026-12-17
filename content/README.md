# Authoring

Content lives in Git; no database is required.

- `articles/*.md`: JSON front matter (title, subtitle, reading time and kind), followed by Markdown paragraphs and `##` headings. Inline **bold** and `code` are supported.
- Fenced `forgetcode` JSON blocks embed players, formulas, diagrams, citations, code examples and videos. They compile to the existing reader's typed blocks; raw HTML is not executed.
- `collections/*.json`: ordered article IDs, collection description and optional introduction video.
- `lessons/*.py`: executable tutorial source. The matching JSON file contains authored narration, scene cues and code line references.
- `index.json`: published order. Collection members are not duplicated among independent home-page topics.

Run `npm run build` to validate references and compile the content to static JSON. The generated files in `dist` are deployment output, not the authoring source.

Rendered Manim videos and caption files live in `tensor_lens/static/tutorial-media`. Runtime trace data comes from actual Python execution in an isolated Vercel Sandbox.
