import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";
import type { Request } from "express";
import multer from "multer";
import { UPLOADS_DIR } from "./env.ts";
import { UnprocessableError } from "./errors.ts";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype] ?? ""}`);
  },
});

const multerInstance = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new UnprocessableError("Images must be JPEG, PNG, WebP or GIF"));
    }
  },
});

/** Accepts optional `frontImage` and `backImage` files (multipart requests only). */
export const uploadCardImages = multerInstance.fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
]);

export interface UploadedFiles {
  frontImage?: Express.Multer.File[];
  backImage?: Express.Multer.File[];
}

export function getUploadedFiles(req: Request): UploadedFiles {
  return (req.files as UploadedFiles | undefined) ?? {};
}

export async function deleteImageFile(filename: string | null | undefined): Promise<void> {
  if (!filename) return;
  // basename guards against path tricks; filenames are server generated anyway
  await rm(path.join(UPLOADS_DIR, path.basename(filename)), { force: true });
}

export async function deleteImageFiles(filenames: Array<string | null | undefined>): Promise<void> {
  await Promise.all(filenames.map((name) => deleteImageFile(name)));
}

/** Removes files multer stored for a request that ultimately failed. */
export async function cleanupUploadedFiles(req: Request): Promise<void> {
  const files = getUploadedFiles(req);
  const all = [...(files.frontImage ?? []), ...(files.backImage ?? [])];
  await deleteImageFiles(all.map((f) => f.filename));
}
