import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ApplicationError } from "../lib/errors.ts";
import { cleanupUploadedFiles, MAX_IMAGE_BYTES } from "../lib/upload.ts";
import type { ApiErrorResponse } from "../shared/types.ts";

function isBodyParseError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
}

export async function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (res.headersSent) {
    next(err);
    return;
  }
  await cleanupUploadedFiles(req).catch(() => undefined);

  let status = 500;
  let body: ApiErrorResponse = { error: "Internal server error" };

  if (err instanceof ApplicationError) {
    status = err.status;
    body = err.details === undefined ? { error: err.message } : { error: err.message, details: err.details };
  } else if (err instanceof multer.MulterError) {
    status = 400;
    body = {
      error:
        err.code === "LIMIT_FILE_SIZE"
          ? `Image file exceeds ${MAX_IMAGE_BYTES / 1024 / 1024}MB limit`
          : err.message,
    };
  } else if (isBodyParseError(err)) {
    status = 400;
    body = { error: "Malformed JSON body" };
  } else {
    console.error("Unhandled error:", err);
  }

  res.status(status).json(body);
}
