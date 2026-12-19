export const fishingRegions = [
  {
    code: "UK",
    name: "United Kingdom",
    iso3: "GBR",
    href: "/spots/uk",
    description:
      "A map of fisheries and reservoirs in the United Kingdom. Names, notes, and websites where they were written down.",
    searchPlaceholder: "Sunrise lakes, Barston…",
    kinds: [
      { kind: "fishery", label: "Fishery" },
      { kind: "reservoir", label: "Reservoir" },
    ],
  },
  {
    code: "FR",
    name: "France",
    iso3: "FRA",
    href: "/spots/fr",
    description:
      "A map of fishing places in France: public waters, private ticket lakes, federal carpodromes, trout parks, and night stretches.",
    searchPlaceholder: "Lac du Der, Brillac…",
    kinds: [
      { kind: "public", label: "Public" },
      { kind: "private", label: "Private" },
      { kind: "federal", label: "Federal" },
      { kind: "trout-park", label: "Trout park" },
      { kind: "night", label: "Night" },
    ],
  },
] as const;

export type FishingRegion = (typeof fishingRegions)[number];

export function countryHref(code: string) {
  return `/spots/${code.toLowerCase()}`;
}
