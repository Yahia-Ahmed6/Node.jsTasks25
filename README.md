# Flashcards App: Part 1 (API, login, middleware)

A flashcards app. This folder adds the backend: the API routes, login with a JWT cookie,
and the middleware that checks the data and who is allowed to do what.

## API routes

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create an account and sign in |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Get the signed-in user |
| GET | `/api/collections` | List your collections |
| POST | `/api/collections` | Create a collection |
| GET | `/api/collections/:collectionId` | Get one collection |
| PATCH | `/api/collections/:collectionId` | Rename a collection |
| DELETE | `/api/collections/:collectionId` | Delete a collection and its cards |
| GET | `/api/collections/:collectionId/cards` | List the cards |
| POST | `/api/collections/:collectionId/cards` | Create a card (images optional) |
| PATCH | `/api/collections/:collectionId/cards/:cardId` | Edit a card |
| DELETE | `/api/collections/:collectionId/cards/:cardId` | Delete a card |

All routes except register, login and logout need you to be signed in.
Full details are in `routes.md`.

## What you need

- Node.js 22.18 or newer (check with `node -v`)
- PostgreSQL installed and running

## How to run it

1. Create the database (once). In a terminal:

   ```
   createdb flashcards
   ```

   If `createdb` is not found, open `psql` and run `CREATE DATABASE flashcards;` instead.

2. Make your settings file. Copy `.env.example` to a new file named `.env`
   (Mac/Linux: `cp .env.example .env`, Windows: `copy .env.example .env`).
   Open `.env` and check `DATABASE_URL`: it must use your own PostgreSQL username and password.
   `JWT_SECRET` must be at least 16 characters.

3. Install and start:

   ```
   npm install
   npm run db:push
   npm run seed
   npm run dev
   ```

   - `db:push` creates the tables.
   - `seed` adds a demo account (optional).
   - `dev` builds the frontend and starts the server.

4. Open http://localhost:3000/index.html and sign in with
   `demo@example.com` / `password123` (or register a new account).

## Where things are

- `src/routes/`: the API endpoints (auth, collections, cards)
- `src/middleware/`: `checkAuth` (are you signed in?), `validate` (is the data correct?), `errorHandler` (sends error messages)
- `src/lib/ownership.ts`: checks that a collection belongs to the signed-in user
- `src/db/`: the database tables
- `public/` and `src/client/`: the frontend. It was given to you, so do not edit it.

## If something goes wrong

- "Invalid environment variables": `.env` is missing, or `JWT_SECRET` is shorter than 16 characters.
- A database connection error: PostgreSQL is not running, or `DATABASE_URL` has the wrong username, password or database name.
- "database does not exist": do step 1 again.
- Port 3000 already in use: change `PORT` in `.env`.
