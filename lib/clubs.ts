export type FishingClub = {
  slug: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  address: string;
  websiteUrl: string;
  watersUrl: string;
  summary: string;
};

export const fishingClubs: readonly FishingClub[] = [
  {
    slug: "leeds-and-district-asa",
    name: "Leeds and District Amalgamated Society of Anglers",
    area: "Yorkshire",
    latitude: 53.801193,
    longitude: -1.524193,
    address: "The Anglers Club, 75 Stoney Rock Lane, Beckett Street, Leeds, LS9 7TB",
    websiteUrl: "https://www.leedsdasa.co.uk/",
    watersUrl: "https://www.leedsdasa.co.uk/waters-az.php",
    summary:
      "A yearbook club. Members fish the river stretches, canal stretches, and lakes on their A to Z.",
  },
];

export function findClub(slug: string) {
  return fishingClubs.find((club) => club.slug === slug) ?? null;
}
