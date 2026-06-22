import type { CatalogItem } from "../../types";

export const dijkstra: CatalogItem = {
  id: "dijkstra",
  title: "Dijkstra's Shortest Path",
  topic: "Algorithms",
  color: "#58C4DD",
  motif: "graph",
  duration: "22:47",
  views: "534K",
  date: "Dec 2024",
  desc: "A greedy frontier expands outward from the source, always committing to the closest unvisited node next. We animate the relaxation of every edge and prove why the first time you reach a node is the best time.",
  formula: "\\(O\\big((V+E)\\log V\\big)\\)",
  note: "With a binary heap as the priority queue, every vertex and edge is processed once with a logarithmic update — giving the familiar \\(O((V+E)\\log V)\\) bound.",
  chapters: [
    { t: "0:00", label: "The shortest-path problem" },
    { t: "3:30", label: "A greedy frontier" },
    { t: "9:00", label: "Relaxing edges" },
    { t: "15:20", label: "Why greedy is correct" },
    { t: "19:40", label: "Heaps and complexity" },
  ],
};
