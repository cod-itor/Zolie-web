/**
 * Demo posts, comments and hashtags in the real API shapes. Owner: Agent A.
 * Ported from the old mock data (src/mocks/legacy/posts.ts).
 */
import type { CommentResponse, HashtagResponse, MediaItemResponse, PollResponse, PostResponse } from "@/types/api"

import { ago, ahead } from "../router"
import { demoSounds } from "./media"
import { demoPlaces, photo, users } from "./users"

export const postId = (n: number) => `00000000-0000-4000-a100-${String(n).padStart(12, "0")}`
export const commentId = (n: number) => `00000000-0000-4000-a200-${String(n).padStart(12, "0")}`
const mediaId = (n: number) => `00000000-0000-4000-a300-${String(n).padStart(12, "0")}`
export const optionId = (n: number) => `00000000-0000-4000-a400-${String(n).padStart(12, "0")}`

let mediaSeq = 0
export const img = (name: string, width = 1080, height = 1350): MediaItemResponse => ({
  id: mediaId(++mediaSeq),
  kind: "image",
  url: photo(name),
  width,
  height,
  durationMs: null,
})

const place = (nameEn: string) => demoPlaces.find((p) => p.nameEn === nameEn) ?? null

function base(
  n: number,
  partial: Partial<PostResponse> & Pick<PostResponse, "type" | "author" | "createdAt">,
): PostResponse {
  return {
    id: postId(n),
    caption: null,
    visibility: "public",
    media: [],
    poll: null,
    place: null,
    sound: null,
    textBackground: null,
    textStyle: null,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    reachCount: null,
    likedByMe: false,
    myReaction: null,
    topReactions: [],
    savedByMe: false,
    isMine: partial.author.id === users.me.id,
    isPinned: false,
    commentsEnabled: true,
    hideLikeCount: false,
    updatedAt: partial.createdAt,
    ...partial,
  }
}

const poll: PollResponse = {
  options: [
    { id: optionId(1), text: "Kampot", voteCount: 539, percent: 42 },
    { id: optionId(2), text: "Koh Rong", voteCount: 450, percent: 35 },
    { id: optionId(3), text: "Mondulkiri", voteCount: 295, percent: 23 },
  ],
  totalVotes: 1284,
  endsAt: ahead(60 * 48),
  ended: false,
  allowMultiple: false,
  resultsHidden: true,
  votedOptionIds: [],
}

export function createDemoPosts(): PostResponse[] {
  return [
    base(1, {
      type: "photo",
      author: users.dara,
      caption: "ព្រះអាទិត្យរះនៅអង្គរវត្តព្រឹកនេះ ស្អាតណាស់ 🌅 #AngkorSunrise",
      media: [img("angkor-sunset", 1080, 1130)],
      place: place("Siem Reap"),
      createdAt: ago(120),
      likeCount: 1204,
      commentCount: 5,
      shareCount: 12,
      topReactions: ["💜", "🙏", "🔥"],
      likedByMe: true,
      myReaction: "💜",
    }),
    base(2, {
      type: "text",
      author: users.me,
      caption: "Who’s heading to the Water Festival this weekend? 🚣 Meet us at Sisowath Quay! #BonOmTouk",
      textBackground: "sunrise",
      textStyle: "bold",
      visibility: "followers",
      createdAt: ago(35),
      likeCount: 342,
      commentCount: 0,
      shareCount: 9,
      reachCount: 2810,
      topReactions: ["💜", "🔥", "😂"],
    }),
    base(3, {
      type: "poll",
      author: users.malis,
      caption: "Long weekend trip — where are we going? 🏝️",
      poll,
      visibility: "public",
      createdAt: ago(180),
      likeCount: 96,
      commentCount: 0,
      shareCount: 3,
      topReactions: ["😂", "💜", "👏"],
    }),
    base(4, {
      type: "carousel",
      author: users.chanthy,
      caption: "Phnom Penh breakfast tour 🍜 Four spots under $3 — swipe for my favourite kuy teav. #PPEats",
      media: [img("kuyteav"), img("curry-bowl"), img("amok"), img("amok-plate")],
      place: place("Phnom Penh"),
      createdAt: ago(300),
      likeCount: 2398,
      commentCount: 0,
      shareCount: 96,
      topReactions: ["😍", "🔥", "💜"],
      savedByMe: true,
    }),
    base(5, {
      type: "photo",
      author: users.visal,
      caption: "Golden hour on the Preaek Tuek Chhu 🛶 #Kampot",
      media: [img("kampot-sunset", 1350, 1080)],
      place: place("Kampot"),
      sound: demoSounds[2] ?? null,
      createdAt: ago(60 * 25),
      likeCount: 3090,
      commentCount: 0,
      shareCount: 240,
      topReactions: ["😍", "💜", "👏"],
    }),
    base(6, {
      type: "audio",
      author: users.bopha,
      caption: "Practising on the tro after dinner 🎻 be kind lol",
      media: [{ id: mediaId(900), kind: "audio", url: null, width: null, height: null, durationMs: 92_000 }],
      sound: demoSounds[1] ?? null,
      place: place("Battambang"),
      createdAt: ago(360),
      likeCount: 518,
      commentCount: 0,
      shareCount: 14,
      topReactions: ["👏", "💜", "😍"],
    }),
    base(7, {
      type: "photo",
      author: users.nary,
      caption: "Koh Rong mornings ☀️ #KohRong",
      media: [img("beach", 1080, 1080)],
      place: place("Koh Rong"),
      createdAt: ago(60 * 30),
      likeCount: 812,
      topReactions: ["😍", "🔥"],
    }),
    base(8, {
      type: "text",
      author: users.sophea,
      caption: "សួស្តីទាំងអស់គ្នា! ថ្ងៃនេះអាកាសធាតុល្អណាស់ ☀️",
      textBackground: "mekong",
      textStyle: "classic",
      createdAt: ago(60 * 40),
      likeCount: 140,
      topReactions: ["🙏", "💜"],
    }),
    base(9, {
      type: "carousel",
      author: users.dara,
      caption: "Temples of Siem Reap 🛕 #AngkorSunrise",
      media: [img("bayon-face"), img("taprohm"), img("temple-gold")],
      place: place("Siem Reap"),
      createdAt: ago(60 * 50),
      likeCount: 1520,
      topReactions: ["🙏", "😮", "💜"],
    }),
    base(10, {
      type: "photo",
      author: users.me,
      caption: "Pub Street lights ✨ #SiemReap",
      media: [img("pubstreet-night", 1080, 1350)],
      place: place("Siem Reap"),
      isPinned: true,
      createdAt: ago(60 * 72),
      likeCount: 420,
      reachCount: 5120,
      topReactions: ["🔥", "💜"],
    }),
    base(11, {
      type: "photo",
      author: users.rithy,
      caption: "Market umbrellas in Phnom Penh 🌂 #PPEats",
      media: [img("market-umbrellas", 1080, 1080)],
      place: place("Phnom Penh"),
      createdAt: ago(60 * 80),
      likeCount: 233,
      topReactions: ["💜"],
    }),
    base(12, {
      type: "photo",
      author: users.sokha,
      caption: "Independence Monument at dusk 🇰🇭",
      media: [img("independence", 1080, 1350)],
      place: place("Phnom Penh"),
      createdAt: ago(60 * 96),
      likeCount: 611,
      topReactions: ["🙏", "💜"],
    }),
  ]
}

const c = (
  n: number,
  author: PostResponse["author"],
  text: string,
  minutesAgo: number,
  extra: Partial<CommentResponse> = {},
): CommentResponse => ({
  id: commentId(n),
  author,
  text,
  parentId: null,
  replyCount: 0,
  likeCount: 0,
  likedByMe: false,
  isMine: author.id === users.me.id,
  isAuthor: false,
  createdAt: ago(minutesAgo),
  ...extra,
})

/** Comments by post id. Top-level newest first; replies oldest first (as the API returns them). */
export function createDemoComments(): Record<string, CommentResponse[]> {
  return {
    [postId(1)]: [
      c(1, users.malis, "ស្អាតណាស់! What time did you get there? 🌅", 100, {
        likeCount: 24,
        likedByMe: true,
        replyCount: 2,
      }),
      c(2, users.dara, "4:30 — tuk-tuk at 4:45. Worth every minute.", 85, {
        parentId: commentId(1),
        likeCount: 8,
        isAuthor: true,
      }),
      c(3, users.me, "Adding this to my list 🙏", 80, { parentId: commentId(1) }),
      c(4, users.visal, "This reflection is unreal. Saving for my next trip 🙏", 78, { likeCount: 12 }),
      c(5, users.bopha, "The colours 🔥", 55, { likeCount: 12 }),
      c(6, users.chanthy, "Now I need a coffee and a sunrise 😂", 30, { likeCount: 3 }),
    ],
  }
}

export const demoHashtags: HashtagResponse[] = [
  { tag: "BonOmTouk", postCount: 12_400 },
  { tag: "PPEats", postCount: 8_900 },
  { tag: "ខ្មែរ", postCount: 21_000 },
  { tag: "AngkorSunrise", postCount: 6_200 },
  { tag: "KohRong", postCount: 4_800 },
  { tag: "KampotPepper", postCount: 3_100 },
  { tag: "Kampot", postCount: 2_900 },
  { tag: "SiemReap", postCount: 2_700 },
]
