import { MAX_DIRECT_UPLOAD_BYTES, MAX_EDGE } from "@/lib/limits";

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The photograph could not be encoded."));
      },
      "image/jpeg",
      quality,
    );
  });
}

async function decodePhotograph(file: File) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return await createImageBitmap(image);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export function needsShrink(file: File) {
  return file.size > MAX_DIRECT_UPLOAD_BYTES;
}

export async function shrinkPhotograph(file: File): Promise<File> {
  if (!needsShrink(file)) return file;

  const bitmap = await decodePhotograph(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The photograph could not be prepared.");
    context.drawImage(bitmap, 0, 0, width, height);

    let quality = 0.86;
    let blob = await canvasToJpeg(canvas, quality);
    while (blob.size > MAX_DIRECT_UPLOAD_BYTES && quality > 0.6) {
      quality -= 0.08;
      blob = await canvasToJpeg(canvas, quality);
    }
    if (blob.size > MAX_DIRECT_UPLOAD_BYTES) {
      throw new Error("The photograph is still too large after shrinking.");
    }

    const name = file.name.replace(/\.[^.]+$/, "") || "photograph";
    return new File([blob], `${name}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}

export function assignInputFile(input: HTMLInputElement | null, file: File) {
  if (!input) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
}
