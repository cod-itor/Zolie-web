/**
 * Demo data for profiles, follows, blocks, close friends, collections, settings, insights, reports, help.
 * Owner: Agent D. Real API shapes (src/types/api.ts).
 */
import type {
  CollectionResponse,
  DeviceResponse,
  HelpArticleResponse,
  InsightsResponse,
  NotificationPreferencesResponse,
  ProfileResponse,
  ReportResponse,
  UserSummaryResponse,
} from "@/types/api"

import { ago } from "../router"
import { demoMe, demoPlaces, photo, users } from "./users"

type Extra = Partial<ProfileResponse> & Pick<ProfileResponse, "followerCount" | "followingCount" | "postCount">

const PROFILE_EXTRAS: Record<string, Extra> = {
  [users.dara.username]: {
    khmerName: "ដារា ពេជ្រ",
    bio: "Sunrise chaser 🌅 Angkor every weekend I can. Photographer from Siem Reap.",
    city: "Siem Reap",
    websiteUrl: "dara.photo",
    coverUrl: photo("angkor-sunset"),
    followerCount: 18_200,
    followingCount: 512,
    postCount: 342,
    followStatus: "following",
    followsMe: true,
    isOnline: true,
    favoritePlaces: [demoPlaces[1]],
    mutualFollowers: [users.malis, users.visal, users.bopha],
    mutualFollowerCount: 11,
  },
  [users.visal.username]: {
    bio: "Motorbike trips around Kampot & Kep 🛵 weekend waterfalls, pepper farms, river sunsets.",
    city: "Kampot",
    coverUrl: photo("kampot-boats"),
    followerCount: 18_200,
    followingCount: 301,
    postCount: 210,
    favoritePlaces: [demoPlaces[2], demoPlaces[3]],
    mutualFollowers: [users.dara, users.malis],
    mutualFollowerCount: 2,
  },
  [users.malis.username]: {
    khmerName: "ម៉ាលិស ជា",
    bio: "Coffee, film cameras and slow mornings ☕️",
    city: "Phnom Penh",
    coverUrl: photo("royal-palace"),
    followerCount: 2_410,
    followingCount: 640,
    postCount: 87,
    followStatus: "following",
    followsMe: true,
    mutualFollowers: [users.dara],
    mutualFollowerCount: 5,
  },
  [users.sophea.username]: {
    bio: "Private diary of a Battambang girl 🌾",
    city: "Battambang",
    isPrivate: true,
    canView: false,
    followerCount: 312,
    followingCount: 290,
    postCount: 41,
    mutualFollowers: [users.nary],
    mutualFollowerCount: 1,
  },
}

export function demoProfile(u: UserSummaryResponse): ProfileResponse {
  if (u.id === users.me.id) {
    return {
      ...u,
      khmerName: demoMe.khmerName,
      bio: demoMe.bio,
      websiteUrl: demoMe.websiteUrl,
      city: demoMe.city,
      coverUrl: demoMe.coverUrl,
      isPrivate: false,
      isMe: true,
      canView: true,
      followStatus: "none",
      followsMe: false,
      isBlockedByMe: false,
      isOnline: true,
      followerCount: demoMe.followerCount,
      followingCount: demoMe.followingCount,
      postCount: demoMe.postCount,
      favoritePlaces: demoMe.favoritePlaces,
      mutualFollowers: [],
      mutualFollowerCount: 0,
      joinedAt: demoMe.createdAt,
    }
  }
  const x: Extra = PROFILE_EXTRAS[u.username] ?? { followerCount: 120, followingCount: 98, postCount: 12 }
  return {
    ...u,
    khmerName: null,
    bio: null,
    websiteUrl: null,
    city: null,
    coverUrl: null,
    isPrivate: false,
    isMe: false,
    canView: true,
    followStatus: "none",
    followsMe: false,
    isBlockedByMe: false,
    isOnline: false,
    favoritePlaces: [],
    mutualFollowers: [],
    mutualFollowerCount: 0,
    joinedAt: ago(60 * 24 * 300),
    ...x,
  }
}

export const demoFollowers: UserSummaryResponse[] = [
  users.dara,
  users.malis,
  users.chanthy,
  users.bopha,
  users.nary,
  users.rithy,
  users.sokha,
]
export const demoFollowingList: UserSummaryResponse[] = [users.dara, users.malis, users.visal, users.chanthy]
export const demoFollowRequests: UserSummaryResponse[] = [users.sophea, users.rithy]
export const demoBlocks: UserSummaryResponse[] = [users.sokha]
export const demoCloseFriends: UserSummaryResponse[] = [users.dara, users.malis]

export function createDemoCollections(): CollectionResponse[] {
  return [
    { id: "00000000-0000-4000-c000-000000000001", name: "Weekend trips", itemCount: 2, createdAt: ago(60 * 24 * 30) },
    { id: "00000000-0000-4000-c000-000000000002", name: "Eat this", itemCount: 1, createdAt: ago(60 * 24 * 12) },
  ]
}

export const demoNotificationPrefs: NotificationPreferencesResponse = {
  follows: true,
  likes: true,
  comments: true,
  mentions: true,
  matches: true,
  messages: true,
  storyInteractions: true,
  events: false,
  pausedUntil: null,
}

export const demoDevices: DeviceResponse[] = [
  { id: "00000000-0000-4000-d000-000000000001", deviceName: "Pixel 8", platform: "android", lastSeenAt: ago(12) },
  { id: "00000000-0000-4000-d000-000000000002", deviceName: "iPhone 15", platform: "ios", lastSeenAt: ago(60 * 26) },
]

export function demoInsights(days: number): InsightsResponse {
  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.parse("2026-11-15T00:00:00Z") - (days - 1 - i) * 86_400_000)
    const wave = Math.round(900 + 500 * Math.sin(i / 2.3) + i * 18 + (i % 7 === 5 ? 700 : 0))
    return {
      date: d.toISOString().slice(0, 10),
      reach: Math.max(80, wave),
      profileVisits: Math.max(5, Math.round(wave / 9)),
      newFollowers: Math.max(0, Math.round(wave / 120) - 2),
    }
  })
  const sum = (k: "reach" | "profileVisits" | "newFollowers") => daily.reduce((s, d) => s + d[k], 0)
  return {
    days,
    accountsReached: Math.round(sum("reach") * 0.62),
    profileVisits: sum("profileVisits"),
    newFollowers: sum("newFollowers"),
    daily,
    topPosts: [
      {
        postId: "00000000-0000-4000-a100-000000000001",
        type: "photo",
        caption: "Sunrise at Angkor Wat 🌅",
        reach: 12_400,
        likeCount: 1_840,
        commentCount: 96,
      },
      {
        postId: "00000000-0000-4000-a100-000000000002",
        type: "carousel",
        caption: "Kampot weekend",
        reach: 8_200,
        likeCount: 960,
        commentCount: 41,
      },
      {
        postId: "00000000-0000-4000-a100-000000000003",
        type: "poll",
        caption: "Best kuy teav in PP?",
        reach: 5_100,
        likeCount: 310,
        commentCount: 128,
      },
    ],
    audience: [
      { city: "Phnom Penh", viewers: 4_800 },
      { city: "Siem Reap", viewers: 1_900 },
      { city: "Battambang", viewers: 820 },
      { city: "Kampot", viewers: 610 },
    ],
  }
}

export function createDemoReports(): ReportResponse[] {
  return [
    {
      id: "00000000-0000-4000-e000-000000000001",
      targetType: "post",
      targetId: "00000000-0000-4000-a100-000000000009",
      reason: "scam",
      details: "Selling fake concert tickets",
      status: "resolved",
      resolutionNote: "We removed the post. Thank you.",
      createdAt: ago(60 * 24 * 3),
      reviewedAt: ago(60 * 24 * 2),
    },
    {
      id: "00000000-0000-4000-e000-000000000002",
      targetType: "user",
      targetId: users.sokha.id,
      reason: "harassment",
      details: null,
      status: "reviewing",
      resolutionNote: null,
      createdAt: ago(60 * 5),
      reviewedAt: null,
    },
  ]
}

export const demoHelp: HelpArticleResponse[] = [
  {
    id: 1,
    topic: "account",
    titleEn: "How do I change my username?",
    titleKm: "តើខ្ញុំប្តូរឈ្មោះអ្នកប្រើដោយរបៀបណា?",
    bodyEn:
      "Go to Settings → Account → Edit profile, type a new username and save. Usernames use lowercase letters, numbers, dots and underscores.",
    bodyKm: "ចូលទៅ ការកំណត់ → គណនី → កែប្រវត្តិរូប វាយឈ្មោះថ្មី ហើយរក្សាទុក។ ឈ្មោះអ្នកប្រើប្រើអក្សរតូច លេខ ចំណុច និង _។",
    popular: true,
  },
  {
    id: 2,
    topic: "privacy",
    titleEn: "Make my account private",
    titleKm: "ធ្វើឲ្យគណនីរបស់ខ្ញុំឯកជន",
    bodyEn:
      "Turn on Private account in Settings → Privacy. Only followers you approve will see your posts, clips and stories.",
    bodyKm: "បើក “គណនីឯកជន” នៅក្នុង ការកំណត់ → ឯកជនភាព។ មានតែអ្នកតាមដានដែលអ្នកអនុម័តទេ ដែលឃើញការបង្ហោះ ក្លីប និងរឿង។",
    popular: true,
  },
  {
    id: 3,
    topic: "dating_safety",
    titleEn: "Meeting someone from Sneh",
    titleKm: "ការជួបនរណាម្នាក់ពីស្នេហ៍",
    bodyEn:
      "Meet in a busy public place, tell a friend where you’re going, and keep chatting in Zolie until you feel comfortable.",
    bodyKm: "ជួបនៅកន្លែងសាធារណៈដែលមានមនុស្សច្រើន ប្រាប់មិត្តថាអ្នកទៅណា ហើយបន្តជជែកក្នុង Zolie រហូតដល់អ្នកមានអារម្មណ៍ស្រួល។",
    popular: false,
  },
  {
    id: 4,
    topic: "reporting",
    titleEn: "What happens after I report something?",
    titleKm: "តើមានអ្វីកើតឡើងបន្ទាប់ពីខ្ញុំរាយការណ៍?",
    bodyEn:
      "Our team reviews reports within 24 hours. The person isn’t told who reported them. You can follow the status under Your reports.",
    bodyKm:
      "ក្រុមរបស់យើងពិនិត្យរបាយការណ៍ក្នុងរយៈពេល ២៤ ម៉ោង។ គេមិនដឹងថាអ្នកណារាយការណ៍ទេ។ អ្នកអាចតាមដានស្ថានភាពនៅក្រោម “របាយការណ៍របស់អ្នក”។",
    popular: true,
  },
]
