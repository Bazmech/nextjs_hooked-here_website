export type ActionState = { ok: false; error: string } | { ok: true; nonce: number };

export const initialActionState: ActionState = { ok: false, error: "" };

export type CatchView = {
  id: string;
  title: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string;
  capturedAt: string | null;
  createdAt: string;
};

export type SpotListItem = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  kind: string;
  note: string | null;
  websiteUrl: string | null;
};

export type LogCard = {
  id: string;
  name: string;
  placeName: string | null;
  visibility: "private" | "public";
  ownerLabel: string | null;
  updatedAt: string;
  catchCount: number;
  pinnedCount: number;
  coverId: string | null;
};
