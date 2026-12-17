/**
 * Static demo content for the marketing page, in the real API shapes so the landing can show the
 * actual app components (rendered non-interactive). Nothing here is fetched or sent anywhere.
 */
import type {
  DatingCardResponse,
  EventResponse,
  MessageResponse,
  PostResponse,
  StickerResponse,
  UserSummaryResponse,
} from "@/types/api"

import { av, photo } from "./assets"

const NOW = Date.parse("2026-11-15T19:00:00+07:00")
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString()
const ahead = (min: number) => new Date(NOW + min * 60_000).toISOString()

const person = (id: string, username: string, displayName: string, avatar: string): UserSummaryResponse => ({
  id: `showcase-${id}`,
  username,
  displayName,
  avatarUrl: av(avatar),
})

export const showcasePeople = {
  dara: person("dara", "dara.pp", "Dara Pich", "dara"),
  malis: person("malis", "malis.m", "Malis Chea", "malis"),
  visal: person("visal", "visal.rides", "Visal Rath", "visal"),
  sophea: person("sophea", "sophea.c", "Sophea Chan", "sophea"),
  sreypich: person("sreypich", "sreypich.k", "Sreypich Kim", "sreypich"),
}

export const showcasePost: PostResponse = {
  id: "showcase-post",
  type: "photo",
  caption: "Golden hour on the Preaek Tuek Chhu 🛶",
  visibility: "public",
  author: showcasePeople.malis,
  media: [
    { id: "showcase-media", kind: "image", url: photo("kampot-sunset"), width: 1080, height: 1080, durationMs: null },
  ],
  poll: null,
  place: { id: "showcase-place", type: "province", nameEn: "Kampot", nameKm: "កំពត", popular: true },
  sound: null,
  textBackground: null,
  textStyle: null,
  likeCount: 2_418,
  commentCount: 132,
  shareCount: 41,
  reachCount: null,
  likedByMe: true,
  myReaction: "😍",
  topReactions: ["😍", "💜", "🙏"],
  savedByMe: false,
  isMine: false,
  isPinned: false,
  commentsEnabled: true,
  hideLikeCount: false,
  createdAt: ago(120),
  updatedAt: ago(120),
}

export const showcaseClips = [
  { id: "showcase-clip-1", thumb: photo("kohrong-tree"), views: "12.4K" },
  { id: "showcase-clip-2", thumb: photo("kuyteav"), views: "48.9K" },
]

export const showcaseStoryRings = [
  { user: showcasePeople.sreypich, ring: "none" as const, label: "You" },
  { user: showcasePeople.dara, ring: "story" as const, label: "dara" },
  { user: showcasePeople.malis, ring: "close-friends" as const, label: "malis" },
  { user: showcasePeople.visal, ring: "story" as const, label: "visal" },
]

export const showcaseSticker: StickerResponse = {
  id: "showcase-sticker",
  type: "question",
  prompt: "Best kuy teav in Phnom Penh? 🍜",
  emoji: null,
  endsAt: null,
  x: 0.5,
  y: 0.6,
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
}

const msg = (id: string, sender: UserSummaryResponse, text: string | null, extra: Partial<MessageResponse> = {}) =>
  ({
    id: `showcase-${id}`,
    conversationId: "showcase-chat",
    senderId: sender.id,
    sender,
    clientMessageId: null,
    type: "text",
    text,
    media: null,
    storyId: null,
    sharedPostId: null,
    sharedReelId: null,
    reactions: [],
    createdAt: ago(5),
    ...extra,
  }) satisfies MessageResponse

export const showcaseMessages = {
  hello: msg("m1", showcasePeople.sophea, "ញ៉ាំបាយហើយឬនៅ? 😄"),
  reply: msg("m2", showcasePeople.sreypich, "Not yet! Banh chok? 🍜"),
  voice: msg("m3", showcasePeople.sophea, null, {
    type: "voice",
    media: { id: "showcase-voice", kind: "audio", url: null, width: null, height: null, durationMs: 24_000 },
  }),
}

export const showcaseEvent: EventResponse = {
  id: "showcase-event",
  title: "Water Festival Night Market",
  description: "Food stalls, boat races and fireworks along the river.",
  category: "festival",
  coverUrl: photo("royal-palace"),
  startsAt: ahead(60 * 24 * 3),
  endsAt: ahead(60 * 24 * 3 + 300),
  place: { id: "showcase-pp", type: "city", nameEn: "Phnom Penh", nameKm: "ភ្នំពេញ", popular: true },
  venueName: "Sisowath Quay",
  isFree: true,
  priceNote: null,
  visibility: "public",
  showGuestList: true,
  host: showcasePeople.dara,
  interestedCount: 1_820,
  goingCount: 642,
  myRsvp: "going",
  friendsGoing: [showcasePeople.malis, showcasePeople.visal],
  friendsGoingCount: 6,
  isMine: false,
  createdAt: ago(60 * 24 * 10),
}

export const showcaseDatingCard: DatingCardResponse = {
  userId: "showcase-sneh",
  displayName: "Sophea",
  age: 26,
  bio: "Film photos, iced coffee and weekend trips to Kep.",
  gender: "woman",
  lookingFor: "relationship",
  education: null,
  occupation: "Architect",
  city: "Phnom Penh",
  distanceBand: "2–5 km",
  interests: [
    { id: 6, nameEn: "Photography", nameKm: "ការថតរូប" },
    { id: 4, nameEn: "Coffee", nameKm: "កាហ្វេ" },
    { id: 2, nameEn: "Travel", nameKm: "ការធ្វើដំណើរ" },
  ],
  sharedInterests: [{ id: 4, nameEn: "Coffee", nameKm: "កាហ្វេ" }],
  photos: [{ id: "showcase-sneh-photo", kind: "image", url: av("sophea"), width: 800, height: 1000, durationMs: null }],
  promptAnswers: [
    {
      id: "showcase-prompt",
      promptId: 1,
      promptEn: "My perfect Sunday",
      promptKm: "ថ្ងៃអាទិត្យដ៏ល្អឥតខ្ចោះ",
      answer: "Sunrise at Angkor, nom banh chok, nap.",
    },
  ],
}
