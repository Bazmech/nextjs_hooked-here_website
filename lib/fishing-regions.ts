export const fishingRegions = [
  {
    code: "UK",
    name: "United Kingdom",
    href: "/spots/uk",
  },
  {
    code: "FR",
    name: "France",
    href: "/spots/fr",
  },
] as const;

export type FishingRegion = (typeof fishingRegions)[number];
