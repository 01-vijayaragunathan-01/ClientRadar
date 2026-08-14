# Deploying ClientRadar

Frontend on **Netlify**, backend on **Render**, database on **Turso**.

Follow the parts in order. The backend must be live before the frontend, because
the frontend needs the backend's URL.

---

## Before you start

You need accounts on: GitHub, Render, Netlify. All free.
Your Turso database already exists and holds your data.

---

## Part 1 — Push to GitHub

### 1.1 Create the repository

Go to [github.com/new](https://github.com/new).

- **Repository name:** `clientradar`
- **Public** or **Private** — either works
- Do **not** tick "Add a README", "Add .gitignore", or "Choose a license".
  The project already has these, and ticking them causes a conflict on first push.

Click **Create repository**. Leave the page open — you need the URL.

### 1.2 Push from your machine

Open a terminal in the project folder and run these one at a time:

```bash
git init
git add .
git commit -m "ClientRadar"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/clientradar.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

### 1.3 Check what was uploaded

Refresh the GitHub page. You should see `client/`, `server/`, `README.md`.

You should **not** see `.claude`, `.env`, `node_modules`, or `dev.db`.

**About `.claude`:** you are right that it does not belong on GitHub. It holds
local assistant settings, nothing the application uses — no file imports it and
no build step reads it. It is already listed in `.gitignore`, along with
`.commandcode`, so git skips both automatically. The project builds and runs
identically without them.

Also excluded, and this one matters more: **`.env`**. It contains your OpenRouter
key, your Turso token and your session secret. Those go into Render's dashboard
instead, never into git. `.env.example` is committed as documentation and holds
no real values.

> If you ever see `.env` in a commit, treat those keys as compromised: rotate the
> OpenRouter key and the Turso token immediately.

---

## Part 2 — Deploy the backend to Render

### 2.1 Create the service

1. Go to [dashboard.render.com](https://dashboard.render.com)
2. **New +** → **Web Service**
3. **Connect a repository** → authorise GitHub → pick `clientradar`

### 2.2 Fill in the settings

| Field | Value |
|---|---|
| **Name** | `clientradar-api` |
| **Region** | Singapore (closest to your Turso database) |
| **Branch** | `main` |
| **Root Directory** | `server` |
| **Runtime** | Node |
| **Build Command** | `npm ci --include=dev && npx prisma generate && npm run build` |
| **Start Command** | `npm start` |
| **Instance Type** | Free |

**Root Directory must be `server`.** Leaving it blank makes Render look for
`package.json` in the project root, where there isn't one, and the build fails
immediately.

**`--include=dev` is required, not decoration.** Because `NODE_ENV=production`
is set below, npm sets `omit=dev` and skips every devDependency — including
`typescript` and all the `@types/*` packages the compiler needs. Drop the flag
and the build dies with dozens of errors like:

```
error TS7016: Could not find a declaration file for module 'express'
```

Confusingly, `tsc` still *runs*, because `@types/node` arrives as a transitive
dependency of something else. Only the type packages go missing.

The running server is unaffected: `npm start` executes the compiled JavaScript
in `dist/`, which needs only `dependencies`.

### 2.3 Add the environment variables

Scroll to **Environment Variables** and add each of these with **Add Environment
Variable**. Copy the values from your local `server/.env`.

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | your `libsql://…turso.io` URL |
| `TURSO_AUTH_TOKEN` | your Turso token |
| `AUTH_SECRET` | a new long random string — see below |
| `AUTH_TOKEN_TTL` | `7d` |
| `OPENROUTER_API_KEY` | your OpenRouter key |
| `AI_MODEL` | `nvidia/nemotron-3-super-120b-a12b:free` |
| `AI_MODEL_FALLBACKS` | `openai/gpt-oss-20b:free,nvidia/nemotron-3-nano-30b-a3b:free` |
| `YOUTUBE_API_KEY` | your YouTube key |
| `BUSINESS_DATA_PROVIDER` | `openstreetmap` |
| `ADMIN_EMAILS` | `buildforscale@gmail.com` |
| `FRONTEND_URL` | `http://localhost:5173` for now — corrected in Part 4 |

Generate a fresh `AUTH_SECRET` (do not reuse the local one):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Do **not** set `PORT`. Render provides it and the server reads it automatically.

### 2.4 Deploy

Click **Create Web Service**. The first build takes 3–5 minutes.

When it finishes, copy your URL from the top of the page. It looks like:

```
https://clientradar-api.onrender.com
```

### 2.5 Check it works

Open this in your browser:

```
https://clientradar-api.onrender.com/api/health
```

You should see `{"success":true,"data":{"status":"ok",...}}`.

If `aiConfigured` is `false`, the OpenRouter key did not save — re-check Part 2.3.

---

## Part 3 — Deploy the frontend to Netlify

### 3.1 Create the site

1. Go to [app.netlify.com](https://app.netlify.com)
2. **Add new site** → **Import an existing project**
3. **Deploy with GitHub** → authorise → pick `clientradar`

### 3.2 Fill in the settings

| Field | Value |
|---|---|
| **Base directory** | `client` |
| **Build command** | `npm run build` |
| **Publish directory** | `client/dist` |

**Base directory must be `client`**, for the same reason as Render's root
directory.

### 3.3 Add the environment variable

Click **Add environment variables** before deploying:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://clientradar-api.onrender.com/api` |

Use **your** Render URL, and keep the `/api` on the end — the frontend appends
paths like `/auth/login` to it. Without `/api` every request 404s.

`VITE_` variables are baked into the JavaScript bundle at build time, so they are
visible to anyone who views your site. That is fine for an API URL and is exactly
why no secret ever gets a `VITE_` prefix.

### 3.4 Deploy

Click **Deploy**. Takes about 2 minutes.

Copy your site URL from the top of the page:

```
https://your-site-name.netlify.app
```

---

## Part 4 — Connect them (do not skip)

Right now the backend still expects the frontend on localhost, so **login will
fail** until you fix this.

1. Go back to Render → your service → **Environment**
2. Edit `FRONTEND_URL` to your exact Netlify URL:

```
https://your-site-name.netlify.app
```

**No trailing slash.** `https://site.netlify.app/` with a slash will not match
and the browser will block every request. (The code strips trailing slashes
defensively, but get it right anyway.)

3. **Save** — Render redeploys automatically, about 2 minutes.

### Why this matters

Two separate things depend on `FRONTEND_URL`:

- **CORS** — the API refuses browser requests from origins it does not know.
- **Cookies** — your session cookie is set with `SameSite=None; Secure` in
  production, which is required for it to travel from `netlify.app` to
  `onrender.com`. Those are different sites, and a `Lax` cookie would simply not
  be sent, so every signed-in request would come back 401.

Netlify deploy previews (`https://abc123--your-site.netlify.app`) are matched
automatically, so you do not need to add them.

If you later add a custom domain, put it in `EXTRA_ORIGINS` on Render,
comma-separated.

---

## Part 5 — Test it

Open your Netlify URL and:

1. **Sign up** — should land on the dashboard
2. **Describe your work** → **Analyse my work**
3. **Analyse a market** → should return real leads
4. Sign in as `buildforscale@gmail.com` → **Admin** appears in the sidebar

Then confirm the data reached Turso:

```bash
cd server && npm run turso:verify
```

Your new account should be in the `User` count.

---

## When something goes wrong

**Login seems to work but you are immediately signed out.**
`FRONTEND_URL` on Render does not exactly match your Netlify URL. Check for a
trailing slash, or `http` instead of `https`.

**Browser console says "blocked by CORS policy".**
Same cause. Fix `FRONTEND_URL` and wait for the redeploy to finish.

**Every API call returns 404.**
`VITE_API_URL` is missing the `/api` suffix. Fix it in Netlify, then
**Deploys → Trigger deploy → Clear cache and deploy site** — the old value is
baked into the previous bundle.

**The first request after a while takes 30 seconds.**
Render's free tier sleeps after 15 minutes of inactivity. The next request wakes
it. This is expected, not a bug.

**Render build fails: "Could not find package.json".**
Root Directory is not set to `server`.

**Render build fails with many `TS7016: Could not find a declaration file` errors.**
The Build Command is missing `--include=dev`. With `NODE_ENV=production` set,
npm skips devDependencies, so `typescript` and the `@types/*` packages the
compiler needs are never installed. Use exactly:

```
npm ci --include=dev && npx prisma generate && npm run build
```

**Refreshing on `/dashboard` gives a 404 from Netlify.**
`client/netlify.toml` already handles this by redirecting all routes to
`index.html`. Confirm the file was committed.

**"AI is busy" on every attempt.**
The free model was withdrawn. Sign in as admin, open **Admin**, pick a different
model from the live free list, and click **Test this model** before saving.

---

## What lives where

| Thing | Where | Notes |
|---|---|---|
| Frontend | Netlify | Static files, rebuilt on every push |
| API | Render | Sleeps on the free tier |
| Database | Turso | Users, leads, businesses, history |
| Secrets | Render dashboard | Never in git |

Every push to `main` redeploys both automatically.
