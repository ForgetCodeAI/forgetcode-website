import type { CatalogItem } from "../../types";

export const eigenvectors: CatalogItem = {
  id: "eigen",
  type: "article",
  title: "Eigenvectors, Visually",
  topic: "Linear Algebra",
  color: "#C77DFF",
  motif: "matrix",
  duration: "7 min",
  readTime: "7 min",
  views: "806K",
  date: "Jan 2025",
  desc: "Most vectors get knocked off their span when a transformation is applied. Eigenvectors are the rare ones that stay on their own line — only stretched or squished. We watch the whole grid deform to find them.",
  formula: "\\(A\\mathbf{v} = \\lambda \\mathbf{v}\\)",
  note: "An eigenvector \\(\\mathbf{v}\\) keeps its direction under the transformation \\(A\\); it is only scaled by its eigenvalue \\(\\lambda\\). These are the axes the transformation is \"really\" built around.",
  chapters: [
    { t: "0:00", label: "Transformations as grid warps" },
    { t: "4:05", label: "Vectors that stay put" },
    { t: "8:40", label: "The eigenvalue equation" },
    { t: "13:10", label: "Finding them by hand" },
  ],
};
