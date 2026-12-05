import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { UnprocessableError } from "../lib/errors.ts";

export function validateBody(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new UnprocessableError("Invalid request body", z.treeifyError(result.error));
    }
    req.body = result.data;
    next();
  };
}

export function validateParams(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      throw new UnprocessableError("Invalid route parameters", z.treeifyError(result.error));
    }
    next();
  };
}
