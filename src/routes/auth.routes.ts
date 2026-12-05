import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { clearAuthCookie, setAuthCookie, signToken } from "../lib/auth.ts";
import { ConflictError, UnauthorizedError } from "../lib/errors.ts";
import { toUserDto } from "../lib/mappers.ts";
import { checkAuth } from "../middleware/checkAuth.ts";
import { validateBody } from "../middleware/validate.ts";
import {loginSchema,registerSchema,type LoginBody,type RegisterBody} from "../validation-schemas/auth.ts";

const router = Router();

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

router.post("/register", validateBody(registerSchema), async (req, res) => {
  const { email, password } = req.body as RegisterBody;

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw new ConflictError("Email is already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const inserted = await db
    .insert(users)
    .values({ email, passwordHash })
    .returning()
    .catch((err: unknown) => {
      if (typeof err === "object" && err !== null && "code" in err && err.code === "23505") {
        throw new ConflictError("Email is already registered");
      }
      throw err;
    });

  const user = inserted[0];
  if (!user) throw new Error("User insert returned no row");

  setAuthCookie(res, signToken({ userId: user.id, email: user.email }));
  res.status(201).json({ user: toUserDto(user) });
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as LoginBody;

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk) throw new UnauthorizedError("Invalid email or password");

  setAuthCookie(res, signToken({ userId: user.id, email: user.email }));
  res.json({ user: toUserDto(user) });
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get("/me", checkAuth, async (req, res) => {
  const userId = req.user?.id;
  if (userId === undefined) throw new UnauthorizedError();

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw new UnauthorizedError();
  res.json({ user: toUserDto(user) });
});

export default router;
