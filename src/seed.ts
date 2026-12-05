import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.ts";
import { collections, flashcards, users } from "./db/schema.ts";

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "password123";

const decks: Record<string, Array<[string, string]>> = {
  "Biology Chapter 1": [
    ["What is the powerhouse of the cell?", "Mitochondria"],
    ["Where does photosynthesis occur?", "Chloroplast"],
    ["What molecule carries genetic information?", "DNA"],
    ["Which organelle packages proteins for export?", "Golgi apparatus"],
  ],
  "Spanish Basics": [
    ["Hello", "Hola"],
    ["Thank you", "Gracias"],
    ["Where is the library?", "¿Dónde está la biblioteca?"],
  ],
};

async function main(): Promise<void> {
  await db.delete(users).where(eq(users.email, DEMO_EMAIL));

  const [user] = await db
    .insert(users)
    .values({ email: DEMO_EMAIL, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) })
    .returning();
  if (!user) throw new Error("Could not create the demo user");

  for (const [title, cards] of Object.entries(decks)) {
    const [collection] = await db.insert(collections).values({ userId: user.id, title }).returning();
    if (!collection) throw new Error(`Could not create collection ${title}`);

    await db.insert(flashcards).values(
      cards.map(([frontText, backText]) => ({ collectionId: collection.id, frontText, backText })),
    );
  }

  console.log(`Seeded ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    void pool.end();
  });
