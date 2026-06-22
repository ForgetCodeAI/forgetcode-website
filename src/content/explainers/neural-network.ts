import type { CatalogItem } from "../../types";

export const neuralNetwork: CatalogItem = {
  id: "nn",
  title: "How a Neural Network Actually Learns",
  topic: "Neural Networks",
  color: "#FC6255",
  motif: "graph",
  duration: "19:02",
  views: "1.2M",
  date: "Feb 2025",
  desc: "Gradient descent, made visual. We follow a single weight as the loss surface tilts beneath it, and watch backpropagation push error backwards through the layers to nudge every parameter at once.",
  formula: "\\(\\theta \\leftarrow \\theta - \\eta\\,\\nabla_{\\theta} J(\\theta)\\)",
  note: "Each step moves the parameters \\(\\theta\\) a little way downhill on the loss surface \\(J\\). The learning rate \\(\\eta\\) sets the step size — too large and you overshoot, too small and you crawl.",
  chapters: [
    { t: "0:00", label: "What is a loss surface?" },
    { t: "2:40", label: "Following the gradient" },
    { t: "7:15", label: "One neuron at a time" },
    { t: "12:30", label: "Backpropagation, visually" },
    { t: "16:20", label: "Why learning rate matters" },
  ],
};
