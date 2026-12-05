import type { FlashcardRow } from "../db/schema.ts";
import type { CollectionDto, FlashcardDto, UserDto } from "../shared/types.ts";

export interface UserRowLike {
  id: number;
  email: string;
  createdAt: Date;
}

export interface CollectionWithCount {
  id: number;
  userId: number;
  title: string;
  cardCount: number;
  createdAt: Date;
}

export function toUserDto(row: UserRowLike): UserDto {
  return { id: row.id, email: row.email, createdAt: row.createdAt.toISOString() };
}

export function toCollectionDto(row: CollectionWithCount): CollectionDto {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    cardCount: row.cardCount,
    createdAt: row.createdAt.toISOString(),
  };
}

const imageUrl = (file: string | null): string | null => (file ? `/uploads/${file}` : null);

export function toFlashcardDto(row: FlashcardRow): FlashcardDto {
  return {
    id: row.id,
    collectionId: row.collectionId,
    frontText: row.frontText,
    frontImageUrl: imageUrl(row.frontImagePath),
    backText: row.backText,
    backImageUrl: imageUrl(row.backImagePath),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
