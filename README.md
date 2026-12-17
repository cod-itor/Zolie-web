# Zolie Web

The website version of **Zolie** — a social app made for Cambodia. Feed, Clips, 24-hour stories, chats, events and **Sneh** (18+ dating, kept separate from your main profile). Built from our "Zolie Web" Figma file, one responsive page per screen, with light and dark mode.

It runs on its own with mock data, and switches to the real ZolieAPI backend with one environment variable.

## Tech stack

|           |                                                                                               |
| --------- | --------------------------------------------------------------------------------------------- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components / Partial Prerendering)                 |
| UI        | React 19.3, Tailwind CSS 4.3, shadcn/ui (CLI 4.24, `radix-nova` style, Radix primitives)      |
| Language  | TypeScript 6.0                                                                                |
| Forms     | react-hook-form + zod 4                                                                       |
| Other     | lucide-react icons, next-themes (dark mode), sonner (toasts), vaul (bottom sheets), input-otp |

> **Why TypeScript 6 and not 7?** TS 7 is out, but `eslint-config-next` / `typescript-eslint` only support `<6.1` right now, so 6.0.3 is the newest version that works with linting. Bump it when typescript-eslint adds TS 7 support.

## Getting started

Needs Node 20.9+.

```bash
npm install
cp .env.example .env.local   # optional — leave it empty to use mock data
npm run dev
```

Open http://localhost:3000.

### Scripts

| Command                       | What it does                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`                 | Dev server                                                                      |
| `npm run build` / `npm start` | Production build / serve it                                                     |
| `npm run lint`                | ESLint (`eslint-config-next`: core-web-vitals + TypeScript + React hooks rules) |
| `npm run typecheck`           | `tsc --noEmit`                                                                  |
| `npm run format`              | Prettier (+ Tailwind class sorting)                                             |
| `npm run check`               | typecheck + lint + format check                                                 |

## Connecting to ZolieAPI

All data goes through one place: `src/lib/api`.

- `src/lib/api/index.ts` — read functions (`getFeed`, `getPost`, `getConversations`, `getEvents`, `getInsights`, `getReportQueue`, …)
- `src/lib/api/mutations.ts` — write actions used by client components (react, save, follow, send message, RSVP, report, moderation…). The UI updates right away and the request goes out in the background.
- `src/lib/api/client.ts` — `apiFetch()` with JSON handling, cookies and a typed `ApiError`
- `src/types/api.ts` — response types (`PostResponse`, `ReelResponse`, `StoryResponse`, `ConversationResponse`, …)

| Variable                    | Meaning                                               |
| --------------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_ZOLIE_API_URL` | Backend base URL. Empty = demo mode with `src/mocks`. |
| `NEXT_PUBLIC_USE_MOCKS`     | `true` forces mock data even when the URL is set.     |

The endpoint paths (`/api/v1/...`) are our best guess — if a route or field is named differently on the backend, change it in `src/lib/api` only. Components never call `fetch` themselves.

In demo mode the clock is fixed to **Sun 15 Nov 2026, 7:00 PM (Phnom Penh)** so "2h ago" labels match the design. All dates are shown in Cambodia time (UTC+7) so the server and browser always agree.

## Folder structure

```
src/
├─ app/                      # routes only — pages stay thin
│  ├─ page.tsx               # landing page (EN / ខ្មែរ switch)
│  ├─ (auth)/                # login, signup (4 steps), forgot password
│  ├─ (app)/                 # signed-in app: sidebar on desktop, bottom bar on phones
│  │  ├─ home, clips, post/[id], sounds/[id], create
│  │  ├─ u/[username]        # profile, clips, saved, collections, followers
│  │  ├─ messages            # inbox + [id] thread + requests
│  │  ├─ notifications, search, tag/[tag], place/[id]
│  │  ├─ events              # list, [id], new
│  │  ├─ sneh                # picks, likes, matches, profile, setup, welcome, under-18
│  │  ├─ settings            # account, privacy, notifications, language, devices, security, help, delete, profile
│  │  ├─ insights, report
│  │  ├─ error.tsx           # offline / failed-to-load state
│  │  └─ not-found.tsx
│  ├─ stories/               # full-screen story viewer + create (no app shell)
│  ├─ guest/                 # browsing without an account (join prompt on actions)
│  ├─ admin/                 # Trust & Safety: report queue, accounts, actions log
│  ├─ not-found.tsx, global-error.tsx
│  └─ fonts/                 # self-hosted woff2 (no Google Fonts request at runtime)
├─ components/
│  ├─ ui/                    # shadcn components (restyled to our tokens)
│  ├─ shared/                # avatar, badges, empty/error states, rich text, relative time
│  ├─ layout/                # sidebar, mobile nav, headers, create menu
│  └─ <feature>/             # feed, clips, stories, profile, messages, events, sneh, settings, …
├─ hooks/                    # useMediaQuery, useOnline, useHydrated
├─ lib/                      # api layer, date/number formatting, reactions, cn()
├─ mocks/                    # typed demo data (same shapes as the API)
└─ types/api.ts
```

## Design tokens

Colors, radius, shadows and the type scale come straight from the Figma variables and live in `src/app/globals.css`:

- `--zo-*` variables hold the raw values for light (`:root`) and dark (`.dark`)
- shadcn's variables (`--primary`, `--background`, …) point at them, so shadcn components match automatically
- Tailwind utilities: `bg-surface`, `bg-subtle`, `text-faint`, `bg-brand-soft`, `text-on-soft`, `text-h1`, `text-title-m`, `text-body-s`, `text-km-body`, `rounded-xl`, `shadow-brand`, …

`cn()` in `src/lib/utils.ts` knows about the custom text sizes, so `cn("text-label-l", "text-white")` keeps both.

Khmer text gets Kantumruy Pro automatically when it's marked `lang="km"` (post captions do this on their own). Koulen is used for big Khmer display headings.

## Demo things to try

- **Login code:** any 6 digits works, except `000000` which shows the wrong-code error.
- **Taken usernames** on signup: `dara.pp`, `malis.m`, `visal.rides`, `zolie`, `admin`.
- **Sneh:** ← / → to pass or like, `I` to send an intro.
- **Clips:** ↑ / ↓ (or J / K) to move between clips.
- **Stories:** ← / → to move, Space to pause, Esc to close.
- **Report:** any post's ••• menu → Report post (3 steps). `/report?type=bug` is the "Report a problem" version.
- **Guest mode:** `/guest` — try to react, comment or follow and you get the join prompt.
- **Admin:** `/admin/reports` — press `/` to search, pick an action and apply it (Undo is in the toast). Also in the account menu → Moderation.
- **Insights:** `/insights?range=7|14|28|90`; the chart works with the mouse or the arrow keys, and has a table view.

## Accessibility & performance notes

- Keyboard friendly: skip link, visible focus rings, arrow-key shortcuts, proper dialog focus handling
- Respects `prefers-reduced-motion`
- Pages render a static shell first and stream the data in (`<Suspense>` with skeletons that match the real layout)
- Images go through `next/image` (WebP, sized per breakpoint); fonts are self-hosted and preloaded

## Before going live

- `/admin` has no login check in this app — the backend must return 403 for non-moderators, and the route should be protected (middleware/proxy or a role check in the layout).
- Hook up real auth (cookie session or JWT) in `src/lib/api/client.ts`.
- Replace the demo photos in `public/images` with real uploads from the API.

## Credits

- Fonts: Plus Jakarta Sans, Kantumruy Pro and Koulen (SIL Open Font License)
- Icons: Lucide (ISC)
- Demo photos: free stock photos used in our Figma file, for the demo only
