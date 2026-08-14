# ClientRadar

Opportunity intelligence for freelancers, agencies and service providers.

A provider describes what they do in plain language. ClientRadar turns that into a structured
profile, analyses businesses for gaps in their digital presence, and returns a ranked list of
opportunities — each carrying the evidence that produced its score.

```
Provider profile → service understanding → business discovery → gap analysis
    → deterministic matching → explainable score → ranked opportunities
```

**The match score is arithmetic, not a language model.** AI is used for one job only: reading the
provider's free-text description and proposing structured fields, which the provider confirms
before anything is scored. Six weighted factors produce the score, so the same inputs always
produce the same result and every point traces back to a rule.

---

## Repository layout

```
ClientRadar/
├── client/            React + TypeScript + Vite front end
│   ├── src/
│   │   ├── components/   ui/ · layout/ · landing/ · motion/ · opportunities/ · dashboard/
│   │   ├── pages/        landing · auth · onboarding · dashboard · opportunities · profile
│   │   ├── contexts/     auth + app state
│   │   ├── services/     API clients
│   │   ├── lib/          axios, gsap, scroll, utils
│   │   └── index.css     Tailwind config — the only stylesheet in the project
│   └── .env.example
└── server/            Express + TypeScript API
    ├── prisma/          schema + migrations (SQLite)
    ├── src/
    │   ├── config/      validated environment
    │   ├── routes/ controllers/ services/ validators/ middleware/
    │   └── app.ts server.ts
    └── .env.example
```

## Prerequisites

- Node.js 20 or newer (developed on 22)
- npm 10 or newer

## Setup

Two terminals, one per service.

### 1. API

```bash
cd server
npm install
cp .env.example .env
```

Generate a session secret and paste it into `.env` as `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Create the database and start the server:

```bash
npx prisma migrate dev
npm run dev
```

The API listens on <http://localhost:4000>. Check it with:

```bash
curl http://localhost:4000/api/health
```

### 2. Web client

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The app runs at <http://localhost:5173>.

## Commands

| Location | Command | Purpose |
| --- | --- | --- |
| `client` | `npm run dev` | Vite dev server |
| `client` | `npm run build` | Type-check and build for production |
| `client` | `npm run lint` | oxlint |
| `server` | `npm run dev` | API with watch mode |
| `server` | `npm run build` | Compile TypeScript to `dist/` |
| `server` | `npm run typecheck` | Type-check without emitting |
| `server` | `npx prisma migrate dev` | Apply migrations in development |
| `server` | `npx prisma studio` | Browse the database |

## Authentication

Sessions are JWTs delivered in an **HTTP-only** cookie, so no token is readable from JavaScript and
the client never stores credentials.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | — | Create an account and open a session |
| `POST` | `/api/auth/login` | — | Open a session |
| `POST` | `/api/auth/logout` | — | Clear the session cookie |
| `GET` | `/api/auth/me` | cookie | Resolve the current session |
| `POST` | `/api/auth/complete-onboarding` | cookie | Mark onboarding finished |

Every response uses one envelope:

```jsonc
// success
{ "success": true, "data": { "user": { "id": "…", "email": "…" } } }

// failure
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [] } }
```

### Security measures

- **Password hashing** — bcrypt at cost 12. Hashes never leave the service layer; the only user
  shape that crosses the wire is a DTO with no hash field.
- **Uniform credential errors** — a wrong password and an unknown email return an identical
  message, and an unknown email still runs a bcrypt comparison so response timing cannot be used
  to enumerate accounts.
- **Mass assignment** — request bodies are parsed through Zod and only named fields are read, so
  `role` or `id` in a payload cannot reach the database.
- **CSRF** — `sameSite: lax` blocks the session cookie on cross-site POSTs. `secure` is set
  outside development.
- **Rate limiting** — 20 requests per 15 minutes on credential endpoints, 200 per minute across
  the rest of the API.
- **Headers and payloads** — `helmet`, credentialed CORS restricted to `FRONTEND_URL`, and a
  100 kB body cap.
- **Secrets** — read from the environment and validated at boot. The server refuses to start on a
  missing `DATABASE_URL` or `AUTH_SECRET`, or on an `AUTH_SECRET` shorter than 32 characters in
  production. `.env` is git-ignored.

## Environment variables

### `server/.env`

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | no | `development` | `development` \| `test` \| `production` |
| `PORT` | no | `4000` | API port |
| `DATABASE_URL` | **yes** | — | SQLite file, e.g. `file:./dev.db` |
| `AUTH_SECRET` | **yes** | — | Signs session JWTs; rotating it signs everyone out |
| `AUTH_TOKEN_TTL` | no | `7d` | Session lifetime |
| `FRONTEND_URL` | no | `http://localhost:5173` | Origin allowed to send credentialed requests |

### `client/.env`

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | no | `http://localhost:4000/api` | API base URL |

Only `VITE_`-prefixed variables reach the browser bundle, so no secret belongs in `client/.env`.

## Front-end conventions

- **Tailwind only.** `client/src/index.css` contains an `@import` and a `@theme` token block and
  nothing else — there are no hand-written CSS rules anywhere in the project. Every visual decision
  is a utility class in JSX.
- **Monochrome by design.** Opportunity signals are carried by weight, fill and typography rather
  than hue, so a strong match and a weak one read differently without colour-coding. Photography is
  rendered grayscale.
- **Motion** is GSAP with ScrollTrigger, centralised in `client/src/lib/motion.ts`. Every animation
  checks `prefers-reduced-motion` and skips rather than shortens.

Two constraints are worth knowing before editing layout, because both silently break pinning:

- No `scroll-behavior: smooth` on `<html>` — it desynchronises ScrollTrigger. Anchor links call
  `scrollToSection()` in `lib/scroll.ts` instead.
- Use `overflow-x-clip`, never `overflow-x-hidden`, on ancestors of pinned or sticky elements —
  `hidden` forces `overflow-y` to compute as `auto`, creating a scroll container.

## Product language

The system identifies prospects; it does not predict conversions. Wording follows from that:

- “No official website detected from the available business data” — never “this business has no
  website”. Absence from the data is not proof of absence.
- “High potential opportunity based on available signals” — never “this business will become your
  customer”.

Digital presence is three-state throughout: **detected**, **not detected**, **unknown**.

## Lead discovery

The working loop: describe yourself once, then pull ranked leads for any area and
business type.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/leads/categories` | Business types available to search |
| `POST` | `/api/ai/parse-provider-profile` | Free text → structured services, industries, budget, location |
| `POST` | `/api/ai/save-provider-profile` | Persist the fields the provider confirmed |
| `GET` | `/api/profile` | The saved targeting profile |
| `POST` | `/api/leads/discover` | Run a search: `{ area, category, count }` |
| `GET` | `/api/leads` | Saved leads, filtered and paginated |
| `GET` | `/api/leads/:id` | One lead, scoped to the owner |
| `PATCH` | `/api/leads/:id/status` | Move a lead through the pipeline |

### Where the business data comes from

Two OpenStreetMap APIs, both free, both public, neither needing a key:

- **Nominatim** turns `"Madurai"` into a bounding box.
- **Overpass** returns businesses tagged inside that box, with address, phone,
  email, website, social links, opening hours and a last-edited timestamp.

Nothing is scraped — these are documented APIs returning structured data. They
are donated infrastructure with a published usage policy, so the provider sends
an identifying `User-Agent`, caches area lookups for a day, caches every business
row in SQLite, and the discovery endpoint is rate limited to 10 searches per five
minutes per account.

Absence of a `website` tag is what makes a business a lead for a web developer.
Because that is *absence from the data*, every string the product renders says
"not detected" rather than "does not have".

### Never returning the same lead twice

A `Lead` row is unique on `(userId, businessId)`. A search excludes anything the
account has already been shown before scoring, and the unique index enforces it
even when two searches run at once. The response returns exactly the rows that
run created, so a repeat search cannot echo back earlier results.

Search twice for restaurants in Madurai and the second run reports
`alreadySeen: 10` and returns ten different businesses.

### Why it works for any freelancer

`server/src/constants/gaps.ts` maps each gap to the services that close it. The
provider's own service list decides which gaps count, so the same restaurant
surfaces different needs to different people:

| Provider | Gaps that score | Services offered against them |
| --- | --- | --- |
| Web developer | no website, no online ordering | website, online menu, WhatsApp ordering |
| Photographer | no photos, no Instagram, no social presence | photography, product photos, video |
| SEO specialist | no website, thin listing detail | SEO, content, Google Ads |

Adding a profession is a row in that table, not a new code path.

### What AI does, and does not, do

AI has exactly one job: read the freelancer's paragraph and propose structured
fields. It is called **once per profile**, never per business.

- It **never** computes or influences a score. Ranking is arithmetic in
  `matching.engine.ts` — same inputs, same output, every time.
- Its output is validated against a Zod schema, and any service or industry id
  it invents is discarded before it can reach scoring.
- The provider confirms the fields before anything is saved.
- With no API key, or on any timeout, rate limit or malformed response, a
  deterministic keyword extractor produces the same shape and the app carries on.

To enable it, put a free key from <https://openrouter.ai/keys> into
`OPENROUTER_API_KEY` in `server/.env`. Models ending in `:free` cost nothing;
the default is `meta-llama/llama-3.3-70b-instruct:free`. `GET /api/health`
reports whether a key is configured.

### The scoring model

Six weighted factors, computed in one place:

| Factor | Weight | Derived from |
| --- | --- | --- |
| Industry fit | 25% | Business category against the provider's target industries |
| Service gap fit | 25% | Weighted gaps the provider's services actually close |
| Location fit | 15% | Distance from the searched area against the service radius |
| Budget fit | 15% | Typical project value for the category against the provider's range |
| Opportunity size | 10% | How completely the business is described upstream |
| Freshness | 10% | How recently the upstream record was edited |

Competition is stored separately and applied as a bounded ±6 point adjustment,
derived from how many businesses in that category and area are already online.
Equal scores break by distance, then by name, so ordering is deterministic.

## Status

Implemented and verified against live data: authentication, AI profile parsing with deterministic
fallback, business discovery from OpenStreetMap, digital-presence analysis, the deterministic
matching engine, lead persistence with cross-search de-duplication, the pipeline state machine, and
the Find leads and Opportunities screens.

Not yet implemented: the dashboard and saved-opportunities screens still read the seeded fixtures in
`client/src/data/` rather than the API, and there is no automated test suite yet — everything above
was verified by hand against the running services.
