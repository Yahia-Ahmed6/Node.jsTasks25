import { and, eq, sql } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import { db } from "../db/index.ts";
import { collections, flashcards, type FlashcardRow } from "../db/schema.ts";
import { NotFoundError } from "./errors.ts";
import type { CollectionWithCount } from "./mappers.ts";

/** Reads a route param that a validate middleware has already checked. */
export function numericParam(req: Request, name: string): number {
  return Number(req.params[name]);
}

/**
 * Loads a collection only if it belongs to the user. A collection owned by
 * someone else is reported as "not found" so its existence is never leaked.
 */
export async function requireOwnedCollection(
  collectionId: number,
  userId: number,
): Promise<CollectionWithCount> {
  const [row] = await db
    .select({
      id: collections.id,
      userId: collections.userId,
      title: collections.title,
      createdAt: collections.createdAt,
      cardCount: sql<number>`count(${flashcards.id})::int`,
    })
    .from(collections)
    .leftJoin(flashcards, eq(flashcards.collectionId, collections.id))
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .groupBy(collections.id);

  if (!row) throw new NotFoundError("Collection not found");
  return row;
}

/** Loads a flashcard that lives in the given (already authorised) collection. */
export async function requireOwnedFlashcard(
  collectionId: number,
  cardId: number,
): Promise<FlashcardRow> {
  const [row] = await db
    .select()
    .from(flashcards)
    .where(and(eq(flashcards.id, cardId), eq(flashcards.collectionId, collectionId)));

  if (!row) throw new NotFoundError("Flashcard not found");
  return row;
}

/**
 * Authorization middleware: needs `req.user` (checkAuth) and a validated
 * `:collectionId`; stores the owned collection in `res.locals.collection`.
 */
export async function authorizeCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = req.user?.id;
  if (userId === undefined) throw new NotFoundError("Collection not found");
  res.locals.collection = await requireOwnedCollection(numericParam(req, "collectionId"), userId);
  next();
}
