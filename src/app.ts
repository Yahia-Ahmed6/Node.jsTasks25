import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import { env, PUBLIC_DIR, UPLOADS_DIR } from "./lib/env.ts";
import { NotFoundError } from "./lib/errors.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import authRoutes from "./routes/auth.routes.ts";
import collectionsRoutes from "./routes/collections.routes.ts";

export function createApp(): Express {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  if (env.NODE_ENV !== "test") {
    app.use((req, _res, next) => {
      console.log(new Date().toLocaleString(), req.method, req.url);
      next();
    });
  }

  app.use("/uploads", express.static(UPLOADS_DIR));
  app.use(express.static(PUBLIC_DIR));

  app.use("/api/auth", authRoutes);
  app.use("/api/collections", collectionsRoutes);

  app.use("/api", () => {
    throw new NotFoundError("Route not found");
  });

  app.use(errorHandler);

  return app;
}
