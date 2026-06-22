import type { CatalogItem } from "../../types";

export const hashTables: CatalogItem = {
  id: "hash",
  title: "Hash Tables, from Scratch",
  topic: "Data Structures",
  color: "#5CD0B3",
  motif: "matrix",
  duration: "15:08",
  views: "298K",
  date: "Oct 2024",
  desc: "Constant-time lookup feels like magic. We build a hash table bucket by bucket, watch collisions pile up, and compare chaining against open addressing as the load factor climbs.",
  formula: "\\(h(k) = k \\bmod m\\)",
  note: "A hash function maps a key \\(k\\) into one of \\(m\\) buckets. A good function spreads keys evenly so that, on average, each bucket holds only a handful — keeping lookups close to constant time.",
  chapters: [
    { t: "0:00", label: "The dream of O(1)" },
    { t: "2:50", label: "Picking a hash function" },
    { t: "6:30", label: "Handling collisions" },
    { t: "11:00", label: "Load factor and resizing" },
  ],
};
