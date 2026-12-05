import { mkdirSync } from "node:fs";
import { createApp } from "./app.ts";
import { env, UPLOADS_DIR } from "./lib/env.ts";

mkdirSync(UPLOADS_DIR, { recursive: true });

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Flashcards server running at http://localhost:${env.PORT}`);
});

