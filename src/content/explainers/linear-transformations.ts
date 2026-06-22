import type { CatalogItem } from "../../types";

export const linearTransformations: CatalogItem = {
  id: "lt",
  type: "presentation",
  title: "Seeing Linear Transformations",
  topic: "Linear Algebra",
  color: "#C77DFF",
  motif: "matrix",
  duration: "5:40",
  views: "243K",
  date: "May 2025",
  desc: "A guided, zooming tour of what a matrix really does to space — narrated, with the grid bending in real time as the camera glides from idea to idea.",
  steps: [
    { kind: "title", x: 0, y: 0, z: 0, rot: 0, title: "Seeing Linear Transformations", sub: "One idea on an infinite canvas — read it, watch it, and listen, all in one place.", narr: "A linear transformation is just a way of moving every point in space at once. Read along, watch it happen, or simply listen." },
    { kind: "text", x: 1240, y: -70, z: -120, rot: 0, ry: -12, heading: "The idea, in one line", lines: ["A transformation takes the entire grid of space and moves it — stretching, rotating, or shearing it — while keeping every line perfectly straight and the origin fixed in place."], narr: "A transformation takes the entire grid of space and moves it, stretching, rotating, or shearing, while keeping every line straight and the origin fixed in place." },
    { kind: "visual", visual: "grid", x: 2460, y: 220, z: 180, rot: 0, heading: "Start with a grid", lines: ["Two basis vectors — i-hat and j-hat —", "describe the whole plane."], narr: "We begin with a grid. Two little arrows, i-hat in green and j-hat in red, describe every point in the plane." },
    { kind: "visual", visual: "vector", x: 3680, y: -260, z: -80, rot: 0, ry: 10, heading: "Every vector is a recipe", lines: ["(3, 2) means three steps along i-hat,", "then two along j-hat."], narr: "Any vector is a recipe. The point three, two means three steps along i-hat and two along j-hat." },
    { kind: "explainer", x: 4960, y: 250, z: 280, rot: 0, heading: "Watch it move", article: ["The two basis arrows carry the whole grid with them. Every other point is a fixed recipe of those two — so wherever they go, it follows.", "That is why a transformation can look wild yet keep every line straight and evenly spaced: the rules never change, only where i-hat and j-hat land."], narr: "Here it is in motion. Watch the grid shear: the lines tilt, but they stay straight and evenly spaced the entire time." },
    { kind: "text", x: 6240, y: -210, z: -160, rot: 0, ry: -14, heading: "Why this matters", lines: ["Because the grid lines stay parallel and evenly spaced, the transformation is completely determined by what it does to just two vectors.", "Track where i-hat and j-hat land, and you have captured everything — every other point simply follows along for the ride.", "That is the quiet, powerful idea hiding inside every matrix you will ever multiply."], narr: "Because the grid lines stay parallel and evenly spaced, the transformation is completely determined by what it does to just two vectors. Track where i-hat and j-hat land, and you have captured everything. Every other point simply follows along for the ride. That is the quiet, powerful idea hiding inside every matrix you will ever multiply." },
    { kind: "formula", x: 7560, y: 210, z: -820, rot: 0, heading: "It is all in two columns", tex: "\\(\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\begin{bmatrix} x \\\\ y \\end{bmatrix} = x\\begin{bmatrix} a \\\\ c \\end{bmatrix} + y\\begin{bmatrix} b \\\\ d \\end{bmatrix}\\)", sub: "The columns are simply the new homes of i-hat and j-hat.", narr: "In symbols: the columns of the matrix are simply the new landing spots of i-hat and j-hat." },
    { kind: "visual", visual: "split", x: 8820, y: -180, z: 240, rot: 8, ry: 20, heading: "Before and after", lines: ["Read the columns, and you can predict", "where any vector in space will land."], narr: "Once you can read those columns, you can predict where any vector will land. That is the whole idea behind matrix multiplication." },
    { kind: "closing", x: 10080, y: 130, z: 0, rot: 0, title: "One idea, three ways.", sub: "You just read it, watched it, and heard it — on a single infinite canvas.", narr: "One idea, seen three ways at once: read, watched, and heard, all on a single infinite canvas." },
  ],
};
