# Zolie Web

The website version of **Zolie** — a social app made for Cambodia. Feed, Clips, 24-hour stories, chats, events and **Sneh** (18+ dating, kept separate from your main profile), in English and Khmer, with light and dark mode.

It runs on the same backend, database and Firebase project as the Zolie Android app: **ZolieAPI** (Spring Boot, `https://zolie-api.ditarector.tech/api/v1`) and **Firebase Auth** (project `zolie-ce801`). Without an API URL it runs in **demo mode** on built-in data, so every screen also works offline.

## What's in it

- **Home**: For you · Following · Nearby tabs, a Welcome card for new accounts, suggested people, an invite prompt while the network is young.
- **Explore & search**: topic chips, a posts + Clips mosaic, people / tags / places results (search works for guests too), hashtag follow, place pages with save and directions.
- **Posts**: text, photos (carousel up to 10), video, polls, audio; a photo editor (crop, rotate, filters, adjustments, alt text) that renders in a Web Worker, fixes EXIF orientation and strips EXIF/GPS before upload; comments with edit, pin and hidden-comment review.
- **Clips**: vertical player with For you / Following, trim + cover frame on upload, sounds.
- **Stories**: text, drawing, stickers (poll, quiz, question, countdown, link), reactions, highlights and archive.
- **Messages**: Messenger-style docked chat windows on desktop, reply / edit / unsend / forward, pinned chats, search, sent → delivered → seen, typing, presence, link previews, message requests, notes and groups.
- **Notifications**: grouped ("Dara and 3 others…"), top-right bell dropdown on desktop, full page on phones.
- **Profiles & settings**: profile tabs, collections (Saved is the default), mute / restrict, close friends, verified ticks, privacy, hidden words, login activity ("This wasn't me"), download my data, deactivate, delete.
- **Events**, **Sneh** (18+ dating) and an **admin console** (reports, accounts, actions log).

## Tech stack

|               |                                                                                        |
| ------------- | -------------------------------------------------------------------------------------- |
| Framework     | Next.js 16.5 (App Router, Turbopack, Cache Components / Partial Prerendering)          |
| UI            | React 19.3, Tailwind CSS 4.3, shadcn/ui (Radix primitives), lucide-react, sonner, vaul |
| Language      | TypeScript 6.0                                                                         |
| Data          | SWR (client cache, cursor paging, optimistic updates)                                  |
| Auth          | Firebase JS SDK (Auth only) + ZolieAPI custom tokens                                   |
| Realtime      | STOMP over WebSocket (`@stomp/stompjs`, loaded on demand)                              |
| Forms & tests | react-hook-form + zod 4 · Vitest                                                       |

> **Why TypeScript 6 and not 7?** `eslint-config-next` / `typescript-eslint` only support `<6.1` right now. Bump it when typescript-eslint adds TS 7 support. Vitest is on 4.x because 5.x needs `@types/node` ≥ 22.

## Getting started

Needs Node 20.9+.

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev
```

Open http://localhost:3000.

### Environment variables

All are public (`NEXT_PUBLIC_…`, inlined at build time). See `.env.example`.

| Variable                                   | Meaning                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_ZOLIE_API_URL`                | ZolieAPI host **without** `/api/v1`, e.g. `https://zolie-api.ditarector.tech`. Empty = demo mode.   |
| `NEXT_PUBLIC_USE_MOCKS`                    | `true` forces demo mode even when the URL is set.                                                   |
| `NEXT_PUBLIC_FIREBASE_API_KEY`             | Firebase web API key of project `zolie-ce801` (same key as the Android app).                        |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`         | `zolie-ce801.firebaseapp.com`                                                                       |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`          | `zolie-ce801`                                                                                       |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`      | `zolie-ce801.firebasestorage.app`                                                                   |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `362614498066`                                                                                      |
| `NEXT_PUBLIC_FIREBASE_APP_ID`              | Optional — only once a Firebase Web app is registered. Auth works without it.                       |
| `NEXT_PUBLIC_LIVE_EVENTS`                  | Optional: `auto` (default), `on` or `off` for the feed / posts / stories / media / presence queues. |
| `NEXT_PUBLIC_REEL_TRIM`                    | Optional: `off` hides Clip trim + cover on upload (on by default).                                  |

`.env*` files are git-ignored (except `.env.example`). Never commit real values.

### Scripts

| Command                       | What it does                                        |
| ----------------------------- | --------------------------------------------------- |
| `npm run dev`                 | Dev server                                          |
| `npm run build` / `npm start` | Production build / serve it                         |
| `npm run check`               | typecheck + lint + Prettier check (run before a PR) |
| `npm test`                    | Vitest unit tests                                   |
| `npx next typegen`            | Regenerate route types after adding / moving routes |
| `npm run format`              | Prettier (+ Tailwind class sorting)                 |

## How it talks to the backend

Everything goes through `src/lib/api` — components never call `fetch` for the API.

- `src/types/api.ts` — the exact ZolieAPI contract (request/response records, nullability, lowercase enums, emoji reactions). Mirrors `dto/request` and `dto/response` in the backend.
- `src/lib/api/endpoints.ts` — every route, typed: `api.feed.home({ cursor })`, `api.posts.like(id, "🙏")`, `api.conversations.send(id, body)`, …
- `src/lib/api/client.ts` — `apiFetch`: sends `Authorization: Bearer <Firebase ID token>` when signed in, refreshes the token once on 401 and otherwise ends the session, maps `{status, code, message}` errors (and `Retry-After`) to `ApiError`.
- `src/lib/api/hooks.ts` — SWR hooks: `useApi`, `useCursorList` (`{items, nextCursor}` paging + infinite scroll that prefetches early), `prefetch`, `useInvalidate`. Shared cache keys live in `keys.ts`.
- `src/lib/api/optimistic.ts` — optimistic writes with rollback + toast; `newClientId()` for `clientMessageId` / `Idempotency-Key`.
- `src/lib/api/upload.ts` — media upload in 3 steps: `POST /media/upload-url` → `PUT` the file to the presigned URL (no Authorization header) → `POST /media/{id}/complete`. Limits: image 10 MB, audio 20 MB, video 100 MB, Clips ≤ 90 s.
- `src/lib/api/errors.ts` — `ApiError` and EN/KM messages for the error codes people can act on.

Data is fetched in the browser (the Firebase token only exists there, many fields are per viewer, and media URLs are presigned for an hour). Pages are thin server components that render client views; public data (public feed, events, profiles, posts) works for guests without a token.

### Sign-in (`src/lib/auth`)

- Password login (email **or** username): `POST /auth/password-login` → `customToken` → Firebase `signInWithCustomToken`.
- Email code login: `POST /auth/email-codes {purpose: "login"}` → `POST /auth/email-codes/login`.
- Google: Firebase `signInWithPopup`.
- Sign-up (5 steps): Firebase `createUserWithEmailAndPassword` → finish profile `POST /me/sync` (one Terms agreement here) → optional email verification (`/me/email-verification`) → interests (`PUT /me/interests`, at least 3) → **People to follow** (`GET /onboarding/suggested-follows`, then one `POST /me/follows/bulk`; the step is skipped when the server has no suggestions).
- Forgot password: `POST /auth/email-codes {purpose: "reset_password"}` → `POST /auth/password-reset` (signs out every device; the site logs in again).
- `SessionProvider` loads `GET /me` after sign-in: `PROFILE_REQUIRED` → finish profile, `suspended` → suspension notice. `AppGate` protects the signed-in routes (guests can open public pages with join prompts).
- While the session restores (hard reload), the shell is chosen from a small "signed in last time" hint (`session-hint.ts`: in/out + public @username only) and the gate shows the route's own page skeleton — no blank screen and no guest shell flashing for members.
- "That wasn't me" in login-alert emails opens `/not-me?token=…`: one explicit tap calls `POST /auth/not-me` (logs out every device), then offers a password change.
- Deactivate (`POST /me/deactivate`) signs out; logging in again reactivates the account (the server does it on `GET /me`).

### Live updates (`src/lib/realtime`)

STOMP over `wss://<api host>/ws` with the Firebase token in the CONNECT headers, reconnecting with a fresh token. Subscribes to `/user/queue/{messages,receipts,reactions,typing,conversations,notifications,acks,errors}` plus `feed`, `posts`, `stories`, `media` and `presence` when the server supports them; handlers write straight into the SWR cache (chat incl. edits / unsends / delivered + seen, pins, unread badges, notifications, new posts, counters on watched posts). Items on screen are watched with `SEND /app/watch`. After a reconnect each cached chat resyncs from its newest page.

### Demo mode (`src/mocks`)

When no API URL is set, `apiFetch` answers from an in-browser fake backend (`src/mocks/server.ts`, routes per area in `src/mocks/routes/`) using the same paths and JSON shapes, and sign-in is simulated. It's loaded with a dynamic import, so it never ships in the real-API bundle's main chunk. The demo clock is fixed (Sun 15 Nov 2026, 7 PM Phnom Penh) only in demo mode.

Demo things to try: login code — any 6 digits except `000000`; taken usernames on sign-up: `dara.pp`, `malis.m`, `visal.rides`, `zolie`, `admin`; Sneh ← / → / `I`; Clips ↑ / ↓ or J / K; stories ← / → / Space / Esc; `/guest`; `/admin/reports`.

## Data freshness

Stale-while-revalidate everywhere (SWR): cached data shows instantly and refreshes in the background — screens never blank while revalidating (`keepPreviousData`). Defaults in `src/lib/api/hooks.ts`: revalidate on focus (throttled 30 s) and on reconnect, dedupe window 4 s, retry with backoff (never on 4xx).

| Data                                                             | How it stays fresh                                                                                                                                                    |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Messages, read receipts, reactions, typing, conversation changes | Live over STOMP (`/user/queue/*`), written straight into the cache; after a reconnect each cached chat resyncs from its newest page (deduped by id / clientMessageId) |
| Notifications + unread badge                                     | Live (`/user/queue/notifications` carries the new count); badge fetched once, then every 2 min / on focus                                                             |
| Feed "new posts"                                                 | Live `feed` events when the backend sends them; otherwise a first-page check every 20 s while the tab is visible                                                      |
| Post / clip counters, new comments, poll results                 | Live `posts` events for the items on screen (`SEND /app/watch`)                                                                                                       |
| Story rings                                                      | Live `stories` events (new / removed story)                                                                                                                           |
| Clip processing → ready                                          | Live `media` event; otherwise poll every 3 s until ready                                                                                                              |
| Sneh picks and likes-received count                              | Every 60 s while visible, plus live match / intro notifications                                                                                                       |
| Events list                                                      | Every 5 min while visible; RSVPs update optimistically                                                                                                                |
| Everything else (profiles, settings, search, places, sounds, …)  | On focus / reconnect and after the person's own writes                                                                                                                |

After every write the cache is updated optimistically (rolled back with a toast on failure), then the affected keys are revalidated so every screen agrees without a reload. Presigned media URLs expire after an hour: an image or video that fails to load refetches its owning item once. Polling stops while the tab is hidden (SWR default), and live event queues are used automatically when the backend supports them (`NEXT_PUBLIC_LIVE_EVENTS=auto|on|off`).

## Folder structure

```
src/
├─ app/                      # routes only — pages stay thin
│  ├─ page.tsx               # landing page (EN / ខ្មែរ)
│  ├─ (auth)/                # login, email code, sign-up (5 steps), forgot password, /not-me
│  ├─ (app)/                 # app shell: sidebar, right rail, bottom bar on phones (incl. /guest)
│  ├─ stories/               # full-screen story viewer, create, highlights
│  ├─ admin/                 # reports, accounts, actions log (admins only; the API enforces 403 too)
│  ├─ not-found.tsx          # 404 inside the app frame
│  └─ global-error.tsx
├─ components/
│  ├─ ui/                    # shadcn components (restyled to our tokens)
│  ├─ shared/                # avatar (initials fallback), remote image, data states, route states, rich text, …
│  ├─ layout/                # app gate, route skeletons, sidebar, mobile nav/header, bell, right rail
│  ├─ media-editor/          # photo editor (used by posts and stories)
│  └─ <feature>/             # feed, search, clips, stories, messages, notifications, profile, settings, events, sneh, admin
│                            # each area has page-skeletons.tsx (used by its pages and by the app gate)
├─ lib/
│  ├─ api/                   # data layer (see above)
│  ├─ auth/                  # Firebase client + session
│  ├─ realtime/              # STOMP provider
│  ├─ i18n/                  # EN / KM locale (external store; hydrates in English, then switches)
│  ├─ media-edit/            # client-side image rendering (Worker + OffscreenCanvas), EXIF handling
│  ├─ suggestions.ts         # "why this person" lines (server label in EN, translated in KM)
│  ├─ invite.ts              # Invite friends: share sheet or copy link
│  └─ format.ts              # numbers + SSR-safe dates in Cambodia time (EN / KM)
├─ mocks/                    # demo backend: router, server, data/, routes/
└─ types/api.ts              # ZolieAPI contract
```

## Design, motion and language

- Colors, radius, shadows and the type scale come from the Figma variables in `src/app/globals.css` (`--zo-*`, mapped onto shadcn's variables and Tailwind utilities such as `bg-surface`, `text-faint`, `text-title-m`, `text-km-body`).
- Motion tokens: 150 / 220 / 320 ms, ease-out to enter, ease-in to exit, a gentle spring; utilities like `animate-enter`, `stagger`, `animate-pop`, `press`, `collapsible`, `shimmer`. Everything is transform/opacity and collapses to instant under `prefers-reduced-motion`. Switching sections only fades the centre column in (140 ms, `RouteFade`); shared elements (post media, story ring, event cover) morph with React `<ViewTransition>` only when opening a detail, never on tab navigations.
- Loading: every screen shows a skeleton with the real layout (zero layout shift on swap); "load more" shows row-shaped skeletons; cached screens render instantly. The shimmer works in light and dark and is a still block under reduced motion.
- People without a photo get their initials on a soft tint (`UserAvatar name=…`). One filled brand button per view; the Sunrise gradient is for brand moments and author-chosen backgrounds only; ≥ 44 px touch targets on phones.
- The left sidebar collapses to an icon rail (remembered on desktop); its state is restored before first paint by a small inline script.
- UI copy uses `useLocale().t({ en, km })`. Khmer text is marked `lang="km"` (Kantumruy Pro + taller line height), never uppercase or letter-spaced. The server's language setting applies until someone picks one on the device. The language is read with `useSyncExternalStore` (server snapshot `en`), so even late-streamed Suspense boundaries hydrate without mismatches.

## Deploying (Vercel)

1. Import the GitHub repo; framework preset **Next.js**, build `npm run build`.
2. Add the environment variables above in **Project → Settings → Environment Variables** (Production and Preview). They're inlined at build time, so redeploy after changing them.
3. **Backend CORS:** ZolieAPI only answers browsers from allowed origins (`CORS_ALLOWED_ORIGINS`). Add the Vercel production domain (and preview domains if you use them), or the site can't reach the API.
4. **Firebase:** add the Vercel domain under Firebase Console → Authentication → Settings → **Authorized domains**, or Google sign-in popups will be refused.
5. API media lives on `zolie-files.ditarector.tech` (allowed in `next.config.ts`); presigned URLs are loaded unoptimized.

## Testing

- `npm run check` and `npm run build` before every push (Vitest covers the pure helpers).
- Live checks run against the real API with **throwaway Firebase users** created by a script (Identity Toolkit sign-up + `POST /me/sync`) and always deleted afterwards (`DELETE /api/v1/me`) in a `finally` block, so a failed run never leaves a test account behind. Never put keys or passwords in scripts, logs or commits — read them from the environment.
- Before a push the production build (`next build && next start` on :3000, the origin the API allows) is swept with Playwright in English and Khmer at 390 px and 1440 px, with CPU throttling for loading states.

## Backend status

Every screen is backed by a real endpoint. A few things are left to the product owner: the admin console needs an admin account to review with real data, and there are no separate Terms / Privacy pages yet (links point to Help). Optional server features (live event queues, Clip trimming) are detected or flagged, and the UI hides anything the server doesn't answer instead of faking it.

## Credits

- Fonts: Plus Jakarta Sans, Kantumruy Pro and Koulen (SIL Open Font License)
- Icons: Lucide (ISC)
- Demo photos: free stock photos used in our Figma file, for the demo only
