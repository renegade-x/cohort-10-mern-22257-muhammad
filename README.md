# cohort-10-mern-22257-muhammad
Cohort 10 — MERN (NodeJS+ReactJS) assignment for Muhammad Hassan Khan

A notes app where each user can sign up, log in and keep their own private notes with a rich text editor. The backend is Node + Express + TypeScript with MongoDB, the frontend is React + TypeScript.

This is still being built. So far the backend has user accounts (signup, login, logout) and the notes API with search, export and import, and the frontend has signup, login, the notes dashboard (search, filters, export and import), the rich text note editor and the profile page.

## Requirements

- Node.js 22.12 or newer
- MongoDB Community Server running locally on port 27017

## Running the backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell use `Copy-Item .env.example .env` instead of `cp`.

Then set `JWT_SECRET` in `.env`. The server won't start without it. Any random string of 32+ characters works, for example:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The API starts on http://localhost:5000. Check it with http://localhost:5000/api/health, which should return `{"status":"ok","database":"connected"}`.

### Environment variables

| Name | Example | What it's for |
|---|---|---|
| `PORT` | `5000` | Port the API listens on |
| `NODE_ENV` | `development` | Logs are pretty-printed in development only |
| `LOG_LEVEL` | `info` | Pino log level |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/notes_app` | MongoDB connection string. The database is created on first write |
| `CORS_ORIGIN` | `http://localhost:5173` | Where the frontend runs |
| `JWT_SECRET` | (random, 32+ chars) | Used to sign login tokens. Required |
| `JWT_EXPIRES_IN` | `1d` | How long a login token lasts |

### API

All routes are under `/api`. Routes marked with auth need an `Authorization: Bearer <token>` header, using the token returned by signup or login.

| Method | Path | Auth | What it does |
|---|---|---|---|
| GET | `/health` | no | Health check |
| POST | `/auth/signup` | no | Body `{ name, email, password }`. Returns `{ user, token }` |
| POST | `/auth/login` | no | Body `{ email, password }`. Returns `{ user, token }` |
| POST | `/auth/logout` | yes | Returns 204. The client throws its token away |
| GET | `/auth/me` | yes | Returns `{ user }` for the logged-in user |
| GET | `/notes` | yes | Your notes, most recently updated first. Returns `{ notes }`. See the filters below |
| POST | `/notes` | yes | Body `{ title, content }`. Returns 201 `{ note }` |
| GET | `/notes/export` | yes | Downloads all your notes as `notes.json` |
| POST | `/notes/import` | yes | Body is an exported file, `{ notes: [{ title, content }] }`. Returns 201 `{ imported }` |
| GET | `/notes/:id` | yes | Returns `{ note }` |
| PUT | `/notes/:id` | yes | Body `{ title, content, updatedAt }`, replaces the note. Returns `{ note }`. `updatedAt` is optional: send the value you loaded, and you get a 409 if the note has changed since |
| DELETE | `/notes/:id` | yes | Returns 204 |

`title` is required (up to 150 characters). `content` is the editor's HTML and can be empty. It's cleaned on the server before saving, so only basic formatting tags are kept (paragraphs, headings, bold, italic, underline, strike, lists, quotes, code, horizontal rules).

`GET /notes` takes these optional query parameters, which can be combined:

- `q` - text to look for in the title or content, up to 100 characters. Upper and lower case are treated the same
- `period` - `today`, `7d` or `30d`, by when the note was last updated. `today` starts at midnight in the server's time zone
- `sort` - `newest` (default) or `oldest`

Import takes up to 1000 notes and 5 MB at a time. Every note is checked first, and if one is wrong nothing is saved and the error says which one. Imported notes are added as new notes with today's date, so importing the same file twice gives you two copies. If an import fails without an answer from the server, check your notes before trying again.

An export has all your notes in one file, so it can be over the import limits. To import it, split the `notes` list into several files that each look like `{ "notes": [...] }`, and import them starting with the last one to keep the order.

You only ever see your own notes. Asking for someone else's note, or an id that doesn't exist, returns 404.

Errors always look like `{ "error": { "message": "...", "status": 400 } }`.

### Scripts

- `npm run dev` - start with auto reload
- `npm run build` - compile TypeScript to `dist/`
- `npm start` - run the compiled build
- `npm test` - run the Mocha tests (they don't need MongoDB running)

## Running the frontend

Start the backend first, then in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards every `/api` request to the backend, so the browser only ever talks to one address. If the backend isn't on http://localhost:5000, copy `.env.example` to `.env` and set `API_PROXY_TARGET`.

### Scripts

- `npm run dev` - start the Vite dev server
- `npm run build` - type-check and build to `dist/`
- `npm run preview` - serve the built files
- `npm test` - run the Jest tests
