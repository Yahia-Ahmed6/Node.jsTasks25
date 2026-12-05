import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { COOKIE_NAME, verifyToken } from "../lib/auth.ts";
import { UnauthorizedError } from "../lib/errors.ts";

export async function checkAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token: unknown = req.cookies?.[COOKIE_NAME];
  if (typeof token !== "string") throw new UnauthorizedError();

  const payload = verifyToken(token);
  if (!payload) throw new UnauthorizedError();

  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, payload.userId));
  if (!user) throw new UnauthorizedError();

  req.user = user;
  next();
}
