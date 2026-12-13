export const fishingRegions = [
  {
    code: "UK",
    name: "United Kingdom",
    href: "/UK",
  },
] as const;

export type FishingRegion = (typeof fishingRegions)[number];
