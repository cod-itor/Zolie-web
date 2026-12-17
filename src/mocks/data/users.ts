/**
 * Demo people + the signed-in demo account, in the real API shapes.
 * Shared by every demo route file; owned by the foundation (ask before changing).
 */
import type { MeResponse, PlaceResponse, UserSummaryResponse } from "@/types/api"

import { ago } from "../router"

export const av = (name: string) => `/images/avatars/${name}.webp`
export const photo = (name: string) => `/images/photos/${name}.webp`

const u = (id: string, username: string, displayName: string, avatar: string | null): UserSummaryResponse => ({
  id,
  username,
  displayName,
  avatarUrl: avatar ? av(avatar) : null,
})

export const users = {
  me: u("00000000-0000-4000-8000-000000000001", "sreypich.k", "Sreypich Kim", "sreypich"),
  dara: u("00000000-0000-4000-8000-000000000002", "dara.pp", "Dara Pich", "dara"),
  malis: u("00000000-0000-4000-8000-000000000003", "malis.m", "Malis Chea", "malis"),
  visal: u("00000000-0000-4000-8000-000000000004", "visal.rides", "Visal Rath", "visal"),
  chanthy: u("00000000-0000-4000-8000-000000000005", "chanthy.eats", "Chanthy Eats", "chanthy"),
  bopha: u("00000000-0000-4000-8000-000000000006", "bopha.sings", "Bopha Ly", "bopha"),
  nary: u("00000000-0000-4000-8000-000000000007", "nary.sok", "Nary Sok", "nary"),
  rithy: u("00000000-0000-4000-8000-000000000008", "rithy.sok", "Rithy Sok", "visal"),
  sophea: u("00000000-0000-4000-8000-000000000009", "sophea.c", "Sophea Chan", "sophea"),
  sokha: u("00000000-0000-4000-8000-000000000010", "sokha.meas", "Sokha Meas", "malis"),
} satisfies Record<string, UserSummaryResponse>

export const allUsers = Object.values(users)
export const userById = (id: string) => allUsers.find((x) => x.id === id)
export const userByName = (username: string) => allUsers.find((x) => x.username === username)

export const demoPlaces: PlaceResponse[] = [
  { id: "00000000-0000-4000-9000-000000000001", type: "city", nameEn: "Phnom Penh", nameKm: "ភ្នំពេញ", popular: true },
  { id: "00000000-0000-4000-9000-000000000002", type: "city", nameEn: "Siem Reap", nameKm: "សៀមរាប", popular: true },
  { id: "00000000-0000-4000-9000-000000000003", type: "province", nameEn: "Kampot", nameKm: "កំពត", popular: true },
  { id: "00000000-0000-4000-9000-000000000004", type: "landmark", nameEn: "Koh Rong", nameKm: "កោះរ៉ុង", popular: true },
  { id: "00000000-0000-4000-9000-000000000005", type: "city", nameEn: "Battambang", nameKm: "បាត់ដំបង", popular: false },
]

export const demoMe: MeResponse = {
  ...users.me,
  khmerName: "ស្រីពេជ្រ គីម",
  bio: "Product designer by day, street-food hunter by night 🍜 Sharing sunsets, small cafés and weekend trips around Cambodia.",
  websiteUrl: "sreypich.design",
  city: "Phnom Penh",
  coverUrl: photo("kampot-sunset"),
  email: "sreypich.k@gmail.com",
  accountType: "public",
  role: "admin",
  status: "active",
  suspendedUntil: null,
  ageGroup: "adult",
  dateOfBirth: "1999-06-12",
  followerCount: 1204,
  followingCount: 386,
  postCount: 128,
  favoritePlaces: demoPlaces.slice(0, 3),
  settings: {
    isPrivate: false,
    showOnlineStatus: true,
    readReceipts: true,
    dataSaver: false,
    hideDatingFromFollowing: true,
    whoCanMessage: "everyone",
    whoCanMention: "everyone",
    storyRepliesFrom: "everyone",
    theme: "system",
    locale: "en",
  },
  dating: { eligible: true, status: "active" },
  deleteAfter: null,
  createdAt: ago(60 * 24 * 400),
}
