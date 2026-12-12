import "server-only";

import { del, get, put } from "@vercel/blob";
import { blobPrefix } from "@/lib/branch";

export function catchImagePath(logId: string, catchId: string, branchKey = blobPrefix()) {
  return `${branchKey}/catches/${logId}/${catchId}.webp`;
}

export async function storeCatchImage(pathname: string, body: Buffer) {
  return put(pathname, body, {
    access: "private",
    contentType: "image/webp",
    addRandomSuffix: false,
    allowOverwrite: false,
  });
}

export async function readCatchImage(pathname: string) {
  return get(pathname, { access: "private" });
}

export async function removeCatchImages(pathnames: string[]) {
  const unique = [...new Set(pathnames.filter(Boolean))];
  if (unique.length === 0) return;
  await del(unique);
}
