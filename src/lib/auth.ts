import type { Response } from "express";
import jwt from "jsonwebtoken";
import { jwtPayloadSchema, type JwtPayload } from "../validation-schemas/auth.ts";
import { env } from "./env.ts";

export const COOKIE_NAME = "flashcards_token";
const SEVEN_DAYS_S = 7 * 24 * 60 * 60;

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: SEVEN_DAYS_S });
}

/** Returns the validated payload, or null for any invalid or expired token. */
export function verifyToken(token: string): JwtPayload | null {
  try {
    const result = jwtPayloadSchema.safeParse(jwt.verify(token, env.JWT_SECRET));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
} as const;

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_S * 1000 });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}
