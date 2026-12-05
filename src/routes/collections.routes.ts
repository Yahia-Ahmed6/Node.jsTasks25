import { desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { collections, flashcards } from "../db/schema.ts";
import { UnauthorizedError } from "../lib/errors.ts";
import { toCollectionDto, type CollectionWithCount } from "../lib/mappers.ts";
import { authorizeCollection } from "../lib/ownership.ts";
import { deleteImageFiles } from "../lib/upload.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import {collectionBodySchema,collectionIdParams,type CollectionBody} from "../validation-schemas/collections.ts";
import flashcardsRouter from "./flashcards.routes.ts";

const router = Router();

router.use(checkAuth);

router.get("/", async (req, res) => {
  const userId = req.user?.id;
  if (userId === undefined) throw new UnauthorizedError();

  const rows = await db
    .select({
      id: collections.id,
      userId: collections.userId,
      title: collections.title,
      createdAt: collections.createdAt,
      cardCount: sql<number>`count(${flashcards.id})::int`,
    })
    .from(collections)
    .leftJoin(flashcards, eq(flashcards.collectionId, collections.id))
    .where(eq(collections.userId, userId))
    .groupBy(collections.id)
    .orderBy(desc(collections.createdAt), desc(collections.id));

  res.json({ collections: rows.map(toCollectionDto) });
});

router.post("/", validateBody(collectionBodySchema), async (req, res) => {
  const userId = req.user?.id;
  if (userId === undefined) throw new UnauthorizedError();
  const { title } = req.body as CollectionBody;

  const [row] = await db.insert(collections).values({ userId, title }).returning();
  if (!row) throw new Error("Collection insert returned no row");

  res.status(201).json({ collection: toCollectionDto({ ...row, cardCount: 0 }) });
});

router.get("/:collectionId", validateParams(collectionIdParams), authorizeCollection, (_req, res) => {
  res.json({ collection: toCollectionDto(res.locals.collection as CollectionWithCount) });
});

router.patch(
  "/:collectionId",
  validateParams(collectionIdParams),
  authorizeCollection,
  validateBody(collectionBodySchema),
  async (req, res) => {
    const current = res.locals.collection as CollectionWithCount;
    const { title } = req.body as CollectionBody;

    await db.update(collections).set({ title }).where(eq(collections.id, current.id));
    res.json({ collection: toCollectionDto({ ...current, title }) });
  },
);

router.delete(
  "/:collectionId",
  validateParams(collectionIdParams),
  authorizeCollection,
  async (_req, res) => {
    const current = res.locals.collection as CollectionWithCount;
    const cards = await db
      .select({ front: flashcards.frontImagePath, back: flashcards.backImagePath })
      .from(flashcards)
      .where(eq(flashcards.collectionId, current.id));

    await db.delete(collections).where(eq(collections.id, current.id));
    await deleteImageFiles(cards.flatMap((c) => [c.front, c.back]));

    res.json({ ok: true });
  },
);

router.use("/:collectionId/cards", flashcardsRouter);

export default router;
