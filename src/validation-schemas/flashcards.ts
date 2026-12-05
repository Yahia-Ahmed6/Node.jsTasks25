import { z } from "zod";
import { collectionIdParams } from "./collections.ts";

export const cardParams = collectionIdParams.extend({
  cardId: z.coerce
    .number({ error: "Invalid flashcard ID" })
    .int("Invalid flashcard ID")
    .positive("Invalid flashcard ID"),
});

const text = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(2000, `${label} must be at most 2000 characters`);

const flag = z
  .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
  .optional();

export const createCardSchema = z.object({
  frontText: text("Front text"),
  backText: text("Back text"),
});

export const updateCardSchema = z.object({
  frontText: text("Front text").optional(),
  backText: text("Back text").optional(),
  removeFrontImage: flag,
  removeBackImage: flag,
});

export type CreateCardBody = z.infer<typeof createCardSchema>;
export type UpdateCardBody = z.infer<typeof updateCardSchema>;
