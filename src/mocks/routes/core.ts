/** Demo routes for auth, /me (profile + sync), interests. Owned by the foundation. */
import type { InterestResponse, MeResponse } from "@/types/api"

import { demoMe, userByName } from "../data/users"
import { fail, route, type MockRoute } from "../router"

let me: MeResponse = structuredClone(demoMe)
let myInterests: number[] = [1, 3, 6]

export const demoInterests: InterestResponse[] = [
  [1, "Music", "តន្ត្រី"],
  [2, "Travel", "ការធ្វើដំណើរ"],
  [3, "Food", "អាហារ"],
  [4, "Coffee", "កាហ្វេ"],
  [5, "Movies", "ភាពយន្ត"],
  [6, "Photography", "ការថតរូប"],
  [7, "Sports", "កីឡា"],
  [8, "Football", "បាល់ទាត់"],
  [9, "Fitness", "ហាត់ប្រាណ"],
  [10, "Reading", "ការអាន"],
  [11, "Gaming", "ហ្គេម"],
  [12, "Art", "សិល្បៈ"],
  [13, "Dancing", "ការរាំ"],
  [14, "Cooking", "ការធ្វើម្ហូប"],
  [15, "Technology", "បច្ចេកវិទ្យា"],
  [16, "Fashion", "ម៉ូដ"],
  [17, "Nature", "ធម្មជាតិ"],
  [18, "Pets", "សត្វចិញ្ចឹម"],
].map(([id, nameEn, nameKm]) => ({ id: id as number, nameEn: nameEn as string, nameKm: nameKm as string }))

const TAKEN = ["dara.pp", "malis.m", "visal.rides", "zolie", "admin"]
const sent = { expiresInSeconds: 600, resendAfterSeconds: 45 }
const checkCode = (code: string) => {
  // Demo rule: 000000 is a wrong code so the error state can be seen
  if (code === "000000") fail(422, "INVALID_CODE", "This code is not right. You have 4 tries left.")
}

export const demoMeNow = () => me

export const routes: MockRoute[] = [
  route("GET", "/usernames/:username/availability", ({ params }) => ({
    username: params.username,
    available: !TAKEN.includes(params.username) && !userByName(params.username),
  })),
  route("POST", "/auth/password-login", ({ body }) => {
    if (!body?.identifier || body.password === "wrong")
      fail(401, "INVALID_CREDENTIALS", "Wrong username, email or password.")
    return { customToken: "demo-custom-token" }
  }),
  route("POST", "/auth/email-codes", () => sent),
  route("POST", "/auth/email-codes/login", ({ body }) => (checkCode(body.code), { customToken: "demo-custom-token" })),
  route("POST", "/auth/password-reset", ({ body }) => void checkCode(body.code)),

  route("GET", "/me", () => me),
  route("POST", "/me/sync", ({ body }) => {
    if (TAKEN.includes(body.username)) fail(409, "USERNAME_TAKEN", "This username is already taken.")
    me = { ...me, username: body.username, displayName: body.displayName, dateOfBirth: body.dateOfBirth }
    return me
  }),
  route("PATCH", "/me", ({ body }) => {
    const { avatarMediaId, coverMediaId, favoritePlaceIds, ...rest } = body ?? {}
    void avatarMediaId
    void coverMediaId
    void favoritePlaceIds
    me = { ...me, ...rest }
    return me
  }),
  route("POST", "/me/email-verification", () => sent),
  route("POST", "/me/email-verification/confirm", ({ body }) => void checkCode(body.code)),
  route("GET", "/interests", () => demoInterests),
  route("GET", "/me/interests", () => demoInterests.filter((i) => myInterests.includes(i.id))),
  route("PUT", "/me/interests", ({ body }) => {
    if ((body?.interestIds?.length ?? 0) < 3) fail(422, "RULE_VIOLATION", "Pick at least 3 interests.")
    myInterests = body.interestIds
    return demoInterests.filter((i) => myInterests.includes(i.id))
  }),
]
