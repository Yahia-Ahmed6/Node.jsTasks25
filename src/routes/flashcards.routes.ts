import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { flashcards } from "../db/schema.ts";
import { UnprocessableError } from "../lib/errors.ts";
import { toFlashcardDto } from "../lib/mappers.ts";
import { authorizeCollection, numericParam, requireOwnedFlashcard } from "../lib/ownership.ts";
import { deleteImageFile, getUploadedFiles, uploadCardImages } from "../lib/upload.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import { collectionIdParams } from "../validation-schemas/collections.ts";
import {cardParams,createCardSchema,updateCardSchema,type CreateCardBody,type UpdateCardBody} from "../validation-schemas/flashcards.ts";

const router = Router({ mergeParams: true });

router.get("/", validateParams(collectionIdParams), authorizeCollection, async (req, res) => {
  const rows = await db
    .select()
    .from(flashcards)
    .where(eq(flashcards.collectionId, numericParam(req, "collectionId")))
    .orderBy(asc(flashcards.id));

  res.json({ cards: rows.map(toFlashcardDto) });
});

router.post("/",validateParams(collectionIdParams),authorizeCollection,uploadCardImages,validateBody(createCardSchema),async (req, res) => {
    const body = req.body as CreateCardBody;
    const files = getUploadedFiles(req);

    const [row] = await db
      .insert(flashcards)
      .values({
        collectionId: numericParam(req, "collectionId"),
        frontText: body.frontText,
        backText: body.backText,
        frontImagePath: files.frontImage?.[0]?.filename ?? null,
        backImagePath: files.backImage?.[0]?.filename ?? null,
      })
      .returning();
    if (!row) throw new Error("Flashcard insert returned no row");

    res.status(201).json({ card: toFlashcardDto(row) });
  },
);

router.patch("/:cardId",validateParams(cardParams),authorizeCollection,uploadCardImages,validateBody(updateCardSchema),async (req, res) => {
    const body = req.body as UpdateCardBody;
    const files = getUploadedFiles(req);
    const newFront = files.frontImage?.[0];
    const newBack = files.backImage?.[0];

    const hasChange =
      body.frontText !== undefined ||
      body.backText !== undefined ||
      body.removeFrontImage === true ||
      body.removeBackImage === true ||
      newFront !== undefined ||
      newBack !== undefined;
    if (!hasChange) {
      throw new UnprocessableError("At least one field or image must be provided");
    }

    const card = await requireOwnedFlashcard(
      numericParam(req, "collectionId"),
      numericParam(req, "cardId"),
    );

    const changes: {
      frontText?: string;
      backText?: string;
      frontImagePath?: string | null;
      backImagePath?: string | null;
      updatedAt: Date;
    } = { updatedAt: new Date() };
    if (body.frontText !== undefined) changes.frontText = body.frontText;
    if (body.backText !== undefined) changes.backText = body.backText;

    const replacesFront = newFront !== undefined || body.removeFrontImage === true;
    const replacesBack = newBack !== undefined || body.removeBackImage === true;
    if (replacesFront) changes.frontImagePath = newFront?.filename ?? null;
    if (replacesBack) changes.backImagePath = newBack?.filename ?? null;

    const [updated] = await db
      .update(flashcards)
      .set(changes)
      .where(eq(flashcards.id, card.id))
      .returning();
    if (!updated) throw new Error("Flashcard update returned no row");

    if (replacesFront) await deleteImageFile(card.frontImagePath);
    if (replacesBack) await deleteImageFile(card.backImagePath);

    res.json({ card: toFlashcardDto(updated) });
  },
);

router.delete("/:cardId", validateParams(cardParams), authorizeCollection, async (req, res) => {
  const card = await requireOwnedFlashcard(
    numericParam(req, "collectionId"),
    numericParam(req, "cardId"),
  );

  await db.delete(flashcards).where(eq(flashcards.id, card.id));
  await deleteImageFile(card.frontImagePath);
  await deleteImageFile(card.backImagePath);

  res.json({ ok: true });
});

export default router;
