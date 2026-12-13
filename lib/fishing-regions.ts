export const fishingRegions = [
  {
    code: "UK",
    name: "United Kingdom",
    href: "/spots/uk",
  },
] as const;

export type FishingRegion = (typeof fishingRegions)[number];
