/**
 * Demo Clips (reels) and stories in the real API shapes. Owner: Agent B.
 * Ported from the old mock data; demo videos have no file, so clips show their poster.
 */
import type { MediaItemResponse, ReelResponse, SoundResponse, StickerResponse, StoryResponse } from "@/types/api"

import { ago, DEMO_NOW_MS } from "../router"
import { demoPlaces, photo, users } from "./users"

const id = (n: number, ns = "b") => `00000000-0000-4000-${ns}000-${String(n).padStart(12, "0")}`

export const demoSounds: SoundResponse[] = [
  {
    id: id(1, "a"),
    title: "Original sound",
    artistName: "visal.rides",
    audioUrl: null,
    durationMs: 34_000,
    isLibrary: false,
    useCount: 864,
  },
  {
    id: id(2, "a"),
    title: "Chapei at dusk",
    artistName: "Bopha Ly",
    audioUrl: null,
    durationMs: 62_000,
    isLibrary: true,
    useCount: 2310,
  },
  {
    id: id(3, "a"),
    title: "Kampot nights",
    artistName: "Rithy Sok",
    audioUrl: null,
    durationMs: 48_000,
    isLibrary: true,
    useCount: 512,
  },
  {
    id: id(4, "a"),
    title: "Monsoon lo-fi",
    artistName: "Nary Sok",
    audioUrl: null,
    durationMs: 90_000,
    isLibrary: true,
    useCount: 1204,
  },
]

const reel = (
  n: number,
  r: Pick<
    ReelResponse,
    "author" | "caption" | "durationMs" | "viewCount" | "likeCount" | "commentCount" | "shareCount"
  > &
    Partial<ReelResponse> & { cover: string; minutesAgo: number },
): ReelResponse => {
  const { cover, minutesAgo, ...rest } = r
  return {
    id: id(n),
    status: "ready",
    visibility: "public",
    videoUrl: null,
    thumbnailUrl: photo(cover),
    place: null,
    sound: null,
    likedByMe: false,
    myReaction: null,
    savedByMe: false,
    isMine: false,
    commentsEnabled: true,
    createdAt: ago(minutesAgo),
    ...rest,
  }
}

export const demoReels: ReelResponse[] = [
  reel(1, {
    author: users.visal,
    caption: "Kbal Chhay after the rain 💦 who’s coming next weekend? #Kampot",
    cover: "waterfall-1",
    durationMs: 34_000,
    viewCount: 12_400,
    likeCount: 3100,
    commentCount: 3,
    shareCount: 88,
    sound: demoSounds[0],
    place: demoPlaces[2],
    minutesAgo: 180,
  }),
  reel(2, {
    author: users.rithy,
    caption: "Pub Street on a Friday 🎶 Siem Reap never sleeps",
    cover: "pubstreet-night",
    durationMs: 21_000,
    viewCount: 48_900,
    likeCount: 9800,
    commentCount: 2,
    shareCount: 310,
    likedByMe: true,
    myReaction: "🔥",
    sound: demoSounds[2],
    place: demoPlaces[1],
    minutesAgo: 1260,
  }),
  reel(3, {
    author: users.dara,
    caption: "Morning market on the water — Kampong Phluk 🛶",
    cover: "floating-village",
    durationMs: 45_000,
    viewCount: 21_300,
    likeCount: 4400,
    commentCount: 1,
    shareCount: 61,
    savedByMe: true,
    sound: demoSounds[1],
    minutesAgo: 2100,
  }),
  reel(4, {
    author: users.malis,
    caption: "Diamond Island after work 🛹 first kickflip of the year",
    cover: "skater",
    durationMs: 18_000,
    viewCount: 8200,
    likeCount: 1900,
    commentCount: 0,
    shareCount: 12,
    sound: demoSounds[3],
    minutesAgo: 3000,
  }),
  reel(5, {
    author: users.me,
    caption: "Sunset at the palace ✨",
    cover: "royal-palace",
    durationMs: 15_000,
    viewCount: 940,
    likeCount: 120,
    commentCount: 0,
    shareCount: 3,
    isMine: true,
    sound: demoSounds[0],
    minutesAgo: 4000,
  }),
  reel(6, {
    author: users.chanthy,
    caption: "Fish amok, the slow way 🍃 #KhmerFood",
    cover: "amok",
    durationMs: 52_000,
    viewCount: 31_000,
    likeCount: 6200,
    commentCount: 0,
    shareCount: 140,
    minutesAgo: 5200,
  }),
  reel(7, {
    author: users.bopha,
    caption: "Chapei practice at Wat Phnom 🎶",
    cover: "temple-gold",
    durationMs: 40_000,
    viewCount: 5600,
    likeCount: 980,
    commentCount: 0,
    shareCount: 20,
    sound: demoSounds[1],
    minutesAgo: 6100,
  }),
  reel(8, {
    author: users.nary,
    caption: "Bamboo train, Battambang 🚂",
    cover: "bamboo-road",
    durationMs: 29_000,
    viewCount: 14_200,
    likeCount: 2300,
    commentCount: 0,
    shareCount: 45,
    place: demoPlaces[4],
    minutesAgo: 7000,
  }),
]

/** People the demo account follows (for the Following tab). */
export const demoFollowing = new Set([users.dara.id, users.malis.id, users.visal.id, users.chanthy.id])

const image = (n: number, name: string): MediaItemResponse => ({
  id: id(n, "c"),
  kind: "image",
  url: photo(name),
  width: 1080,
  height: 1920,
  durationMs: null,
})

const sticker = (n: number, s: Partial<StickerResponse> & Pick<StickerResponse, "type">): StickerResponse => ({
  id: id(n, "d"),
  prompt: null,
  emoji: null,
  endsAt: null,
  x: 0.5,
  y: 0.62,
  scale: 1,
  rotation: 0,
  answered: false,
  reminderSet: false,
  responseCount: null,
  options: null,
  myOption: null,
  correctOption: null,
  isCorrect: null,
  url: null,
  mentionedUser: null,
  ...s,
})

const story = (
  n: number,
  s: Pick<StoryResponse, "author"> & Partial<StoryResponse> & { minutesAgo: number },
): StoryResponse => {
  const { minutesAgo, ...rest } = s
  return {
    id: id(n, "e"),
    media: null,
    text: null,
    textBackground: null,
    sharedPost: null,
    sharedReel: null,
    myReaction: null,
    audience: "everyone",
    seen: false,
    isMine: false,
    viewCount: null,
    stickers: [],
    createdAt: ago(minutesAgo),
    expiresAt: new Date(DEMO_NOW_MS + (24 * 60 - minutesAgo) * 60_000).toISOString(),
    ...rest,
  }
}

/** Countdown that always ends ~5 h from the real clock (the backend requires a future end). */
export const inHours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()

export function createDemoStories(): StoryResponse[] {
  return [
    story(1, {
      author: users.me,
      media: image(1, "royal-palace"),
      isMine: true,
      seen: true,
      viewCount: 6,
      stickers: [
        sticker(1, { type: "question", prompt: "Best street food near the palace?", responseCount: 2, y: 0.7 }),
      ],
      minutesAgo: 120,
    }),
    story(2, {
      author: users.dara,
      media: image(2, "bayon-face"),
      stickers: [sticker(2, { type: "emoji_slider", prompt: "How spicy was the crab? 🦀", emoji: "🌶️" })],
      minutesAgo: 180,
    }),
    story(3, { author: users.dara, media: image(3, "taprohm"), minutesAgo: 150 }),
    story(4, {
      author: users.malis,
      media: image(4, "beach"),
      audience: "close_friends",
      stickers: [sticker(3, { type: "countdown", prompt: "Bon Om Touk boat races", endsAt: inHours(5), y: 0.55 })],
      minutesAgo: 180,
    }),
    story(5, { author: users.visal, media: image(5, "waterfall-2"), minutesAgo: 140 }),
    story(6, {
      author: users.visal,
      media: image(6, "kampot-sunset"),
      stickers: [sticker(4, { type: "question", prompt: "Ask me anything about Kampot 🌶️" })],
      minutesAgo: 120,
    }),
    story(7, { author: users.visal, media: image(7, "kampot-boats"), minutesAgo: 100 }),
    story(8, {
      author: users.chanthy,
      text: "Best num banh chok in Phnom Penh? 🍜 Tell me!",
      textBackground: "lotus",
      minutesAgo: 200,
    }),
    story(9, { author: users.bopha, media: image(9, "temple-gold"), seen: true, minutesAgo: 400 }),
    story(10, { author: users.nary, media: image(10, "independence"), seen: true, minutesAgo: 500 }),
  ]
}

export const demoStoryViewers = [users.dara, users.malis, users.visal, users.chanthy, users.bopha, users.nary]

export const demoStickerAnswers = [
  { user: users.dara, text: "Num pang at the corner by Wat Ounalom 🥖", value: null, option: null, createdAt: ago(60) },
  { user: users.malis, text: "The kuy teav stall on St. 178!", value: null, option: null, createdAt: ago(90) },
]
