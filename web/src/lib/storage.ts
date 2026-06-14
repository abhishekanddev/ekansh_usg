import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase";

const MAX_DIMENSION = 1600; // px on the longest edge
const TARGET_QUALITY = 0.82;

/**
 * Downscale + JPEG-compress an image File in the browser to keep USG uploads
 * small (~<800KB) before they hit Storage. Returns a Blob.
 */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, w, h);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Compression failed"))),
      "image/jpeg",
      TARGET_QUALITY
    );
  });
}

/** Compress + upload a USG image; returns its download URL. */
export async function uploadUsgImage(
  hospitalId: string,
  draftId: string,
  file: File
): Promise<string> {
  if (!storage) throw new Error("Storage not configured");
  const blob = await compressImage(file);
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const path = `usg_images/${hospitalId}/${draftId}/${name}`;
  const r = ref(storage, path);
  await uploadBytes(r, blob, { contentType: "image/jpeg" });
  return getDownloadURL(r);
}

/** Upload a signature data-URL (PNG) for a report; returns its download URL. */
export async function uploadSignature(
  hospitalId: string,
  draftId: string,
  dataUrl: string
): Promise<string> {
  if (!storage) throw new Error("Storage not configured");
  const blob = await (await fetch(dataUrl)).blob();
  const path = `usg_images/${hospitalId}/${draftId}/signature-${Date.now()}.png`;
  const r = ref(storage, path);
  await uploadBytes(r, blob, { contentType: "image/png" });
  return getDownloadURL(r);
}
