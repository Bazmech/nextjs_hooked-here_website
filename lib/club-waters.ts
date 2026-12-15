export type WaterKind = "lake" | "river" | "canal";

/** Latitude, longitude. */
export type WaterPoint = readonly [number, number];

export type ClubWater = {
  id: string;
  name: string;
  kind: WaterKind;
  watercourse: string;
  access: string;
  note: string;
  latitude: number;
  longitude: number;
  /** One ring for a lake, or one or more centerlines for a river or canal. */
  paths: readonly (readonly WaterPoint[])[];
  sourceUrl: string;
  closed?: boolean;
};

export function waterKindLabel(kind: WaterKind) {
  if (kind === "lake") return "Lake";
  if (kind === "canal") return "Canal stretch";
  return "River stretch";
}
