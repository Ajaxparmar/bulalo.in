import "server-only";

import { randomUUID } from "node:crypto";
import { uploadImage } from "./cloudinary.mjs";

const MAX_IMAGE_SIZE = 3 * 1024 * 1024;
const imageTypes = new Set(["image/gif", "image/jpeg", "image/png", "image/webp"]);

export async function saveUploadedImage(entry: FormDataEntryValue | null, folder: string) {
  if (!(entry instanceof File) || entry.size === 0) {
    throw new Error("Please select an image to upload");
  }

  if (!imageTypes.has(entry.type)) {
    throw new Error("Only JPG, PNG, GIF, and WebP images are allowed");
  }

  if (entry.size > MAX_IMAGE_SIZE) {
    throw new Error("Image size is too large. Maximum allowed size is 3 MB");
  }

  return uploadImage(Buffer.from(await entry.arrayBuffer()), `bulalo/${folder}/${randomUUID()}`);
}

export async function optionalUploadedImage(entry: FormDataEntryValue | null, folder: string) {
  if (!(entry instanceof File) || entry.size === 0) {
    return null;
  }

  return saveUploadedImage(entry, folder);
}
