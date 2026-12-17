/**
 * Demo data for events, Sneh (dating) and admin, in the real API shapes (src/types/api.ts).
 * Owner: Agent E. Ported from the old mock data.
 */
import type {
  AdminReportResponse,
  AdminUserResponse,
  DatingCardResponse,
  DatingPreferencesResponse,
  DatingProfileResponse,
  DatingPromptResponse,
  EventResponse,
  InterestResponse,
  MatchResponse,
  MediaItemResponse,
  PromptAnswerResponse,
  ReceivedLikeResponse,
  UserSummaryResponse,
} from "@/types/api"

import { ago, ahead } from "../router"
import { av, demoPlaces, photo, users } from "./users"

const [phnomPenh, siemReap, kampot, kohRong, battambang] = demoPlaces

// ── Events ────────────────────────────────────────────────────────────

const event = (
  e: Partial<EventResponse> & Pick<EventResponse, "id" | "title" | "startsAt" | "host">,
): EventResponse => ({
  description: null,
  category: "other",
  coverUrl: null,
  endsAt: null,
  place: null,
  venueName: null,
  isFree: true,
  priceNote: null,
  visibility: "public",
  showGuestList: true,
  interestedCount: 0,
  goingCount: 0,
  myRsvp: null,
  friendsGoing: [],
  friendsGoingCount: 0,
  isMine: false,
  createdAt: ago(60 * 24 * 5),
  ...e,
})

export const demoEvents: EventResponse[] = [
  event({
    id: "00000000-0000-4000-a000-000000000001",
    title: "Water Festival Night Market",
    description:
      "Three nights of street food, lanterns and live music along the river for Bon Om Touk. Bring friends, bring cash for the stalls, and stay for the fireworks over the Tonle Sap.",
    category: "festival",
    coverUrl: photo("royal-palace"),
    startsAt: ahead(60 * 20),
    endsAt: ahead(60 * 25),
    place: phnomPenh,
    venueName: "Sisowath Quay",
    host: users.dara,
    goingCount: 2140,
    interestedCount: 5820,
    myRsvp: "going",
    friendsGoing: [users.dara, users.malis, users.visal],
    friendsGoingCount: 13,
  }),
  event({
    id: "00000000-0000-4000-a000-000000000002",
    title: "Kampot Pepper Harvest Tour",
    description: "Walk the red-pepper rows, taste fresh green pepper and cook a crab lunch at the plantation.",
    category: "food",
    coverUrl: photo("kampot-boats"),
    startsAt: ahead(60 * 24 * 6 + 60 * 13),
    endsAt: ahead(60 * 24 * 6 + 60 * 19),
    place: kampot,
    venueName: "La Plantation",
    isFree: false,
    priceNote: "$15 · lunch included",
    host: users.visal,
    goingCount: 86,
    interestedCount: 340,
    myRsvp: "interested",
    friendsGoing: [users.visal, users.malis, users.chanthy],
    friendsGoingCount: 4,
  }),
  event({
    id: "00000000-0000-4000-a000-000000000003",
    title: "Street 136 Live: Indie Night",
    description: "Four local bands, one tiny stage. Doors 8 PM.",
    category: "music",
    coverUrl: photo("pubstreet-night"),
    startsAt: ahead(60 * 24 * 7 + 90),
    endsAt: ahead(60 * 24 * 7 + 300),
    place: phnomPenh,
    venueName: "Oskar Bar",
    isFree: false,
    priceNote: "$5",
    host: users.rithy,
    goingCount: 120,
    interestedCount: 410,
    friendsGoing: [users.malis],
    friendsGoingCount: 1,
  }),
  event({
    id: "00000000-0000-4000-a000-000000000004",
    title: "Bamboo Train Sunrise Ride",
    description: "Meet at the station at 7, ride the norry through the rice fields, breakfast after.",
    category: "community",
    coverUrl: photo("bamboo-road"),
    startsAt: ahead(60 * 24 * 12 + 60 * 12),
    endsAt: ahead(60 * 24 * 12 + 60 * 16),
    place: battambang,
    venueName: "O Sra Lav station",
    isFree: false,
    priceNote: "$10",
    host: users.bopha,
    goingCount: 42,
    interestedCount: 160,
    friendsGoing: [users.bopha, users.chanthy],
    friendsGoingCount: 2,
  }),
  event({
    id: "00000000-0000-4000-a000-000000000005",
    title: "Koh Rong Beach Clean-up",
    description: "Gloves and bags provided. Lunch on the beach after.",
    category: "community",
    coverUrl: photo("beach"),
    startsAt: ahead(60 * 24 * 19 + 60 * 14),
    endsAt: ahead(60 * 24 * 19 + 60 * 18),
    place: kohRong,
    venueName: "Long Set Beach",
    host: users.chanthy,
    goingCount: 64,
    interestedCount: 210,
    friendsGoing: [users.chanthy, users.malis, users.dara],
    friendsGoingCount: 7,
  }),
  event({
    id: "00000000-0000-4000-a000-000000000006",
    title: "Apsara Dance Evening",
    description: "Classical apsara dance with live pinpeat orchestra.",
    category: "music",
    coverUrl: photo("temple-gold"),
    startsAt: ahead(60 * 24 * 26 + 60 * 24),
    endsAt: ahead(60 * 24 * 26 + 60 * 26),
    place: siemReap,
    venueName: "Chaktomuk Theatre",
    isFree: false,
    priceNote: "$8",
    host: users.me,
    isMine: true,
    showGuestList: false,
    goingCount: 230,
    interestedCount: 640,
    friendsGoing: [users.bopha],
    friendsGoingCount: 1,
  }),
]

export const demoAttendees: UserSummaryResponse[] = [
  users.dara,
  users.malis,
  users.visal,
  users.chanthy,
  users.bopha,
  users.nary,
  users.rithy,
  users.sophea,
]

// ── Sneh ──────────────────────────────────────────────────────────────

const media = (id: string, url: string): MediaItemResponse => ({
  id,
  kind: "image",
  url,
  width: 1080,
  height: 1350,
  durationMs: null,
})

export const demoPrompts: DatingPromptResponse[] = [
  { id: 1, textEn: "My perfect Sunday", textKm: "ថ្ងៃអាទិត្យដ៏ល្អឥតខ្ចោះរបស់ខ្ញុំ" },
  { id: 2, textEn: "I’m weirdly good at", textKm: "ខ្ញុំពូកែចម្លែកណាស់ខាង" },
  { id: 3, textEn: "Let’s go to", textKm: "តោះទៅ" },
  { id: 4, textEn: "Two truths and a lie", textKm: "ការពិតពីរ និងការកុហកមួយ" },
  { id: 5, textEn: "The way to my heart is", textKm: "ផ្លូវទៅកាន់បេះដូងខ្ញុំគឺ" },
]

const answer = (id: string, promptId: number, text: string): PromptAnswerResponse => {
  const p = demoPrompts.find((x) => x.id === promptId)!
  return { id, promptId, promptEn: p.textEn, promptKm: p.textKm, answer: text }
}

const I = (id: number, nameEn: string, nameKm: string): InterestResponse => ({ id, nameEn, nameKm })
const music = I(1, "Music", "តន្ត្រី")
const travel = I(2, "Travel", "ការធ្វើដំណើរ")
const food = I(3, "Food", "អាហារ")
const coffee = I(4, "Coffee", "កាហ្វេ")
const photography = I(6, "Photography", "ការថតរូប")

const card = (
  c: Partial<DatingCardResponse> & Pick<DatingCardResponse, "userId" | "displayName">,
): DatingCardResponse => ({
  age: 26,
  bio: null,
  gender: "woman",
  lookingFor: "relationship",
  education: null,
  occupation: null,
  city: "Phnom Penh",
  distanceBand: "2–5 km",
  interests: [],
  sharedInterests: [],
  photos: [],
  promptAnswers: [],
  ...c,
})

export const demoCards: DatingCardResponse[] = [
  card({
    userId: users.sophea.id,
    displayName: "Sophea",
    age: 25,
    occupation: "Architect",
    photos: [media("dm-s1", av("sophea")), media("dm-s2", photo("beach")), media("dm-s3", photo("market-umbrellas"))],
    promptAnswers: [
      answer("pa-s1", 1, "ញ៉ាំបាយសាច់ជ្រូកនៅផ្សារ រួចជិះកង់តាមមាត់ទន្លេ 🚲"),
      answer("pa-s2", 2, "Finding the best iced coffee in any city."),
    ],
    interests: [music, food, travel],
    sharedInterests: [music, food],
  }),
  card({
    userId: users.bopha.id,
    displayName: "Bopha",
    age: 24,
    occupation: "Musician",
    lookingFor: "casual",
    distanceBand: "5–10 km",
    photos: [media("dm-b1", av("bopha")), media("dm-b2", photo("temple-gold"))],
    promptAnswers: [answer("pa-b1", 4, "I play the tro, I hate mango, I’ve been to Mondulkiri 5 times.")],
    interests: [music, travel],
    sharedInterests: [music],
  }),
  card({
    userId: users.nary.id,
    displayName: "Nary",
    age: 27,
    occupation: "UX writer",
    distanceBand: "1–2 km",
    photos: [media("dm-n1", av("nary")), media("dm-n2", photo("independence"))],
    promptAnswers: [answer("pa-n1", 3, "កំពត for crab and sunset 🦀")],
    interests: [coffee, photography],
    sharedInterests: [coffee],
  }),
]

export const demoMyProfile: DatingProfileResponse = {
  userId: users.me.id,
  status: "active",
  displayName: "Sreypich",
  age: 27,
  bio: "Product designer, street-food hunter 🍜",
  gender: "woman",
  lookingFor: "relationship",
  education: "RUPP",
  occupation: "Product designer",
  city: "Phnom Penh",
  hasLocation: true,
  showAge: true,
  showCity: true,
  showEducation: true,
  showOccupation: true,
  showDistance: true,
  interests: [music, food, photography],
  photos: [
    media("dm-me1", av("sreypich")),
    media("dm-me2", photo("kohrong-tree")),
    media("dm-me3", photo("amok-plate")),
  ],
  promptAnswers: [answer("pa-me1", 1, "ញ៉ាំនំបញ្ចុក រួចដើរលេងមាត់ទន្លេ")],
}

export const demoPreferences: DatingPreferencesResponse = {
  genders: ["man"],
  minAge: 24,
  maxAge: 34,
  maxDistanceKm: 25,
}

export const demoReceived: ReceivedLikeResponse[] = [
  {
    profile: card({
      userId: users.malis.id,
      displayName: "Malis",
      age: 24,
      photos: [media("dm-m1", av("malis"))],
      gender: "man",
    }),
    type: "swipe",
    introMessage: null,
    promptAnswer: null,
    createdAt: ago(45),
  },
  {
    profile: card({
      userId: users.chanthy.id,
      displayName: "Chanthy",
      age: 26,
      photos: [media("dm-c1", av("chanthy"))],
      gender: "man",
    }),
    type: "intro",
    introMessage: "Coffee in Kampot? ☕",
    promptAnswer: demoMyProfile.promptAnswers[0],
    createdAt: ago(180),
  },
]

export const demoMatches: MatchResponse[] = [
  {
    id: "00000000-0000-4000-b000-000000000001",
    conversationId: "00000000-0000-4000-c000-000000000001",
    profile: card({
      userId: users.rithy.id,
      displayName: "Rithy",
      age: 27,
      occupation: "Chef",
      gender: "man",
      photos: [media("dm-r1", av("visal"))],
      sharedInterests: [food],
    }),
    createdAt: ago(180),
  },
  {
    id: "00000000-0000-4000-b000-000000000002",
    conversationId: "00000000-0000-4000-c000-000000000002",
    profile: card({
      userId: users.dara.id,
      displayName: "Dara",
      age: 29,
      gender: "man",
      photos: [media("dm-d1", av("dara"))],
      sharedInterests: [music],
    }),
    createdAt: ago(60),
  },
]

// ── Admin ─────────────────────────────────────────────────────────────

const owner = (id: string, username: string, displayName: string, avatar: string | null): UserSummaryResponse => ({
  id,
  username,
  displayName,
  avatarUrl: avatar ? av(avatar) : null,
})
const OWNERS = {
  lucky: owner("00000000-0000-4000-d000-000000000001", "lucky.deals.kh", "Lucky Deals", "dara"),
  teen: owner("00000000-0000-4000-d000-000000000002", "kh_teen_2011", "Lina", "nary"),
  rk: owner("00000000-0000-4000-d000-000000000003", "rk_808", "RK", null),
  promo: owner("00000000-0000-4000-d000-000000000004", "promo.bot.77", "Promo", null),
  news: owner("00000000-0000-4000-d000-000000000005", "news.now.kh", "News Now KH", "chanthy"),
}

const rep = (
  n: number,
  r: Omit<AdminReportResponse["report"], "id" | "status" | "resolutionNote" | "reviewedAt"> &
    Partial<AdminReportResponse["report"]>,
  reporter: UserSummaryResponse,
  targetOwner: UserSummaryResponse | null,
  targetPreview: string | null,
): AdminReportResponse => ({
  report: {
    id: `00000000-0000-4000-e000-${String(n).padStart(12, "0")}`,
    status: "open",
    resolutionNote: null,
    reviewedAt: null,
    ...r,
  },
  reporter,
  targetOwner,
  targetPreview,
})

export const demoReports: AdminReportResponse[] = [
  rep(
    1,
    {
      targetType: "post",
      targetId: "p-1",
      reason: "scam",
      details: "They asked me to send money for a prize.",
      createdAt: ago(360),
    },
    users.malis,
    OWNERS.lucky,
    "Win an iPhone 15! Send $5 by ABA to join 🎁",
  ),
  rep(
    2,
    {
      targetType: "user",
      targetId: OWNERS.teen.id,
      reason: "underage",
      details: "Says 14 in the bio but has a Sneh profile.",
      createdAt: ago(290),
    },
    users.dara,
    OWNERS.teen,
    "14 🇰🇭 just looking for friends",
  ),
  rep(
    3,
    {
      targetType: "comment",
      targetId: "c-1",
      reason: "harassment",
      details: "Left the same comment on three of my posts.",
      createdAt: ago(215),
    },
    users.bopha,
    OWNERS.rk,
    "go back to your village lol",
  ),
  rep(
    4,
    {
      targetType: "message",
      targetId: "m-1",
      reason: "spam",
      details: "Same message from a new account every day.",
      createdAt: ago(115),
    },
    users.me,
    OWNERS.promo,
    "Congrats! You won a free data pack 🎉 click this link to claim: bit.ly/…",
  ),
  rep(
    5,
    {
      targetType: "story",
      targetId: "s-1",
      reason: "false_info",
      details: "The festival is still on, the city posted it yesterday.",
      createdAt: ago(40),
    },
    users.chanthy,
    OWNERS.news,
    "Water Festival cancelled this year!!",
  ),
  rep(
    6,
    {
      targetType: "post",
      targetId: "p-2",
      reason: "spam",
      details: null,
      createdAt: ago(60 * 30),
      status: "resolved",
      reviewedAt: ago(60 * 26),
      resolutionNote: "Your post was removed under our spam rules.",
    },
    users.visal,
    OWNERS.promo,
    "Follow for follow 🔁🔁",
  ),
]

export function demoAdminUser(id: string): AdminUserResponse | null {
  const o = Object.values(OWNERS).find((x) => x.id === id) ?? Object.values(users).find((x) => x.id === id)
  if (!o) return null
  const against = demoReports
    .filter((r) => r.report.targetType === "user" && r.report.targetId === id)
    .map((r) => r.report)
  return {
    id: o.id,
    username: o.username,
    displayName: o.displayName,
    email: `${o.username.replace(/[^a-z0-9]/g, "")}@example.com`,
    role: "user",
    status: "active",
    ageGroup: o.id === OWNERS.teen.id ? "teen" : "adult",
    suspendedUntil: null,
    createdAt: ago(60 * 24 * 90),
    reportsAgainst: against,
    actions: [],
    verified: o.id === users.dara.id,
    verifiedAt: o.id === users.dara.id ? ago(60 * 24 * 30) : null,
    deactivatedAt: null,
    deleteAfter: null,
    lastActiveAt: ago(45),
  }
}

/** Every demo account (owners of reported content + the demo people), for GET /admin/users. */
export function demoAdminUserIds(): string[] {
  return [...Object.values(users), ...Object.values(OWNERS)].map((x) => x.id)
}
