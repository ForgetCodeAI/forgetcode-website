import type { BodySegment, CatalogItem } from "../types";

/** Fallback body used for items that ship without an explicit `body`. */
export function synthBody(item: CatalogItem | undefined): BodySegment[] {
  if (!item) return [];
  return [
    { kind: "lead", text: item.desc },
    { kind: "h2", text: "Building the intuition" },
    {
      kind: "p",
      text: "Before any symbols, it helps to see the thing move. We start from a picture you can hold in your head and let the formal definition fall out of it, rather than the other way around.",
    },
    {
      kind: "figure",
      motif: item.motif,
      color: item.color,
      text: "The same idea, animated. Watch how the pieces rearrange themselves until the pattern becomes hard to unsee.",
    },
    { kind: "h2", text: "The key relationship" },
    {
      kind: "formula",
      tex: item.formula ?? "",
      text: "Stated compactly, here is the relationship at the heart of it.",
    },
    {
      kind: "p",
      text: "Every term in that line maps onto something in the animation you just watched. Once the picture and the symbols line up, the formula stops being a thing to memorize and becomes a thing to read.",
    },
    {
      kind: "p",
      text: "That is the whole pitch of this format. Read it like an essay, or press play and let it narrate and animate itself. Either way you arrive at the same understanding, by whichever road suits you today.",
    },
  ];
}
