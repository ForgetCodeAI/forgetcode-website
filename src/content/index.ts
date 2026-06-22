import type { CatalogItem } from "../types";

import { gradientDescent } from "./explainers/gradient-descent";
import { linearTransformations } from "./explainers/linear-transformations";
import { fourier } from "./explainers/fourier";
import { neuralNetwork } from "./explainers/neural-network";
import { eigenvectors } from "./explainers/eigenvectors";
import { dijkstra } from "./explainers/dijkstra";
import { riemann } from "./explainers/riemann";
import { hashTables } from "./explainers/hash-tables";
import { bezier } from "./explainers/bezier";

export { TOPICS } from "./topics";

/**
 * The full explainer catalog. Order here = order shown in the home grid.
 * To add an explainer: create a file in `explainers/`, import it above, and
 * drop it into this list. See `explainers/README.md` for the recipe.
 */
export const CATALOG: CatalogItem[] = [
  gradientDescent,
  linearTransformations,
  fourier,
  neuralNetwork,
  eigenvectors,
  dijkstra,
  riemann,
  hashTables,
  bezier,
];

/**
 * Ids the app wires to specific surfaces. Each must match an `id` above.
 * Change these to feature different explainers.
 */
export const FEATURED_ID = "fourier"; // hero on the home page (excluded from the grid)
export const DEFAULT_WATCH_ID = "nn"; // shown when the Watch view opens with no selection
export const DEFAULT_ARTICLE_ID = "gd"; // fallback for the Article view
export const DEFAULT_PRESENTATION_ID = "lt"; // fallback for the Presentation view
