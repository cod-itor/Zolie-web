/** Demo routes. Owner: Agent E — events, dating (Sneh), admin. Real paths (relative to /api/v1), real response shapes. */
import type {
  AdminReportResponse,
  AdminUserResponse,
  AdminUserRowResponse,
  DatingProfileResponse,
  DiscoveryResponse,
  EventResponse,
  MatchResponse,
  ModerationActionResponse,
  ReceivedLikeResponse,
  RsvpStatus,
} from "@/types/api"

import {
  demoAdminUser,
  demoAdminUserIds,
  demoAttendees,
  demoCards,
  demoEvents,
  demoMatches,
  demoMyProfile,
  demoPreferences,
  demoPrompts,
  demoReceived,
  demoReports,
} from "../data/discover"
import { demoMe, demoPlaces, users } from "../data/users"
import { DEMO_NOW_MS, fail, paginate, route, type MockRoute } from "../router"
import { demoInterests } from "./core"

// Mutable demo state (resets on reload)
let events: EventResponse[] = structuredClone(demoEvents)
let profile: DatingProfileResponse | null = structuredClone(demoMyProfile)
let prefs = structuredClone(demoPreferences)
let received: ReceivedLikeResponse[] = structuredClone(demoReceived)
let matches: MatchResponse[] = structuredClone(demoMatches)
let reports: AdminReportResponse[] = structuredClone(demoReports)
const acted = new Set<string>()
let picksUsed = 0
const actions: ModerationActionResponse[] = []
const DAILY = 5

const findEvent = (id: string) => events.find((e) => e.id === id) ?? fail(404, "NOT_FOUND", "This event doesn’t exist.")

/** Exported for tests: change my RSVP on an event and keep the counts right. */
export function setRsvp(e: EventResponse, next: RsvpStatus | null): EventResponse {
  const out = { ...e }
  if (out.myRsvp === "going") out.goingCount--
  if (out.myRsvp === "interested") out.interestedCount--
  if (next === "going") out.goingCount++
  if (next === "interested") out.interestedCount++
  out.myRsvp = next
  return out
}

const replaceEvent = (e: EventResponse) => {
  events = events.map((x) => (x.id === e.id ? e : x))
  return e
}

const requireProfile = () => profile ?? fail(404, "DATING_PROFILE_REQUIRED", "Set up your dating profile first.")
const requireActive = () => {
  const p = requireProfile()
  if (p.status !== "active") fail(403, "DATING_PROFILE_REQUIRED", "Turn Dating on to continue.")
  return p
}
const nextPicksAt = () => new Date(DEMO_NOW_MS + 13 * 3_600_000).toISOString()

function decide(toUserId: string) {
  requireActive()
  if (acted.has(toUserId)) fail(409, "ALREADY_ACTED", "You already decided on this person.")
  const likedMe = received.some((r) => r.profile.userId === toUserId)
  if (!likedMe) {
    if (picksUsed >= DAILY) fail(429, "DAILY_PICKS_USED", "You’ve used today’s picks.")
    picksUsed++
  }
  acted.add(toUserId)
  return likedMe
}

function matchWith(toUserId: string) {
  const r = received.find((x) => x.profile.userId === toUserId)
  const c = r?.profile ?? demoCards.find((x) => x.userId === toUserId)
  // Sophea likes everyone back in the demo, so the match screen can be seen
  if (!r && toUserId !== users.sophea.id) return { matched: false, matchId: null, conversationId: null }
  received = received.filter((x) => x.profile.userId !== toUserId)
  const m: MatchResponse = {
    id: `00000000-0000-4000-b000-${String(matches.length + 10).padStart(12, "0")}`,
    conversationId: `00000000-0000-4000-c000-${String(matches.length + 10).padStart(12, "0")}`,
    profile: c!,
    createdAt: new Date(DEMO_NOW_MS).toISOString(),
  }
  matches = [m, ...matches]
  return { matched: true, matchId: m.id, conversationId: m.conversationId }
}

// Admin V9: per-account state so actions stick for the session
const accounts = new Map<string, AdminUserResponse>()
function userState(id: string): AdminUserResponse | null {
  const known = accounts.get(id)
  if (known) return known
  const u = demoAdminUser(id)
  if (u) accounts.set(id, u)
  return u
}
const summaryOf = (id: string) => {
  const u = userState(id)
  return u ? { id: u.id, username: u.username, displayName: u.displayName, avatarUrl: avatarOf(u.id) } : null
}
const avatarOf = (id: string) =>
  Object.values(users).find((x) => x.id === id)?.avatarUrl ??
  demoReports.find((r) => r.targetOwner?.id === id)?.targetOwner?.avatarUrl ??
  null

export const routes: MockRoute[] = [
  // ── Events ──
  route("GET", "/events", ({ query }) => {
    const from = query.get("from") ? Date.parse(query.get("from")!) : DEMO_NOW_MS
    const to = query.get("to") ? Date.parse(query.get("to")!) : Infinity
    const cat = query.get("category")
    const place = query.get("placeId")
    const list = events
      .filter((e) => {
        const t = Date.parse(e.startsAt)
        return t >= from && t < to && (!cat || e.category === cat) && (!place || e.place?.id === place)
      })
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    return paginate(list, query)
  }),
  route("GET", "/events/:id", ({ params }) => findEvent(params.id)),
  route("POST", "/events", ({ body }) => {
    if (!body?.title?.trim()) fail(400, "VALIDATION_FAILED", "title: must not be blank")
    if (Date.parse(body.startsAt) < DEMO_NOW_MS) fail(422, "RULE_VIOLATION", "The event must start in the future.")
    const e: EventResponse = {
      id: `00000000-0000-4000-a000-${String(events.length + 100).padStart(12, "0")}`,
      title: body.title.trim(),
      description: body.description || null,
      category: body.category ?? "other",
      coverUrl: null,
      startsAt: body.startsAt,
      endsAt: body.endsAt ?? null,
      place: demoPlaces.find((p) => p.id === body.placeId) ?? null,
      venueName: body.venueName || null,
      isFree: body.isFree !== false,
      priceNote: body.priceNote || null,
      visibility: body.visibility ?? "public",
      showGuestList: body.showGuestList !== false,
      host: users.me,
      interestedCount: 0,
      goingCount: 0,
      myRsvp: null,
      friendsGoing: [],
      friendsGoingCount: 0,
      isMine: true,
      createdAt: new Date(DEMO_NOW_MS).toISOString(),
    }
    events = [...events, e]
    return e
  }),
  route("PATCH", "/events/:id", ({ params, body }) => {
    const e = findEvent(params.id)
    if (!e.isMine) fail(403, "FORBIDDEN", "Only the host can change this event.")
    const { placeId, coverMediaId, ...rest } = body ?? {}
    void coverMediaId
    const next = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== null))
    for (const k of ["venueName", "description", "priceNote"]) if (next[k] === "") next[k] = null
    return replaceEvent({
      ...e,
      ...next,
      place: placeId ? (demoPlaces.find((p) => p.id === placeId) ?? e.place) : e.place,
    })
  }),
  route("DELETE", "/events/:id", ({ params }) => {
    const e = findEvent(params.id)
    if (!e.isMine) fail(403, "FORBIDDEN", "Only the host can cancel this event.")
    events = events.filter((x) => x.id !== e.id)
  }),
  route("PUT", "/events/:id/rsvp", ({ params, body }) => replaceEvent(setRsvp(findEvent(params.id), body.status))),
  route("DELETE", "/events/:id/rsvp", ({ params }) => replaceEvent(setRsvp(findEvent(params.id), null))),
  route("GET", "/events/:id/attendees", ({ params, query }) => {
    const e = findEvent(params.id)
    if (!e.showGuestList && !e.isMine) fail(403, "FORBIDDEN", "The host keeps the guest list private.")
    const list = query.get("status") === "interested" ? demoAttendees.slice(3) : demoAttendees
    return paginate(list, query)
  }),

  // ── Sneh ──
  route("GET", "/dating/eligibility", () => {
    if (demoMe.ageGroup === "teen") return { eligible: false, reason: "under_18" }
    if (!profile) return { eligible: false, reason: "no_profile" }
    if (profile.status !== "active") return { eligible: false, reason: profile.status }
    return { eligible: true, reason: null }
  }),
  route("GET", "/dating/profile", () => requireProfile()),
  route("PUT", "/dating/profile", ({ body }) => {
    if (!body?.gender) fail(400, "VALIDATION_FAILED", "gender: must not be blank")
    const base: DatingProfileResponse = profile ?? {
      ...structuredClone(demoMyProfile),
      photos: [],
      promptAnswers: [],
      hasLocation: false,
    }
    const { interestIds, ...rest } = body
    profile = {
      ...base,
      ...rest,
      bio: rest.bio || null,
      education: rest.education || null,
      occupation: rest.occupation || null,
      city: rest.city || null,
      interests: interestIds ? demoInterests.filter((i) => interestIds.includes(i.id)) : base.interests,
    }
    return profile
  }),
  route("PUT", "/dating/profile/photos", ({ body }) => {
    const p = requireProfile()
    const known = new Map([...p.photos, ...demoMyProfile.photos].map((m) => [m.id, m]))
    profile = {
      ...p,
      photos: (body.mediaIds as string[]).map(
        (id) => known.get(id) ?? { id, kind: "image", url: null, width: null, height: null, durationMs: null },
      ),
    }
    return profile
  }),
  route("GET", "/dating/prompts", () => demoPrompts),
  route("PUT", "/dating/profile/prompts", ({ body }) => {
    const p = requireProfile()
    const answers = (body.answers as { promptId: number; answer: string }[]).map((a, i) => {
      const pr =
        demoPrompts.find((x) => x.id === a.promptId) ??
        fail(422, "RULE_VIOLATION", "Each answer needs a prompt that exists.")
      return {
        id: `pa-me-${i}-${a.promptId}`,
        promptId: pr.id,
        promptEn: pr.textEn,
        promptKm: pr.textKm,
        answer: a.answer,
      }
    })
    profile = { ...p, promptAnswers: answers }
    return profile
  }),
  route("PATCH", "/dating/profile/status", ({ body }) => {
    const p = requireProfile()
    profile = { ...p, status: body.status === "on" ? "active" : body.status }
    return profile
  }),
  route("GET", "/dating/preferences", () => (requireProfile(), prefs)),
  route("PUT", "/dating/preferences", ({ body }) => {
    requireProfile()
    if (body.genders && body.genders.length === 0) fail(422, "RULE_VIOLATION", "Pick at least one gender.")
    prefs = { ...prefs, ...body }
    return prefs
  }),
  route("PUT", "/dating/location", () => {
    const p = requireProfile()
    profile = { ...p, hasLocation: true }
  }),
  route("GET", "/dating/discovery", ({ query }): DiscoveryResponse => {
    const p = requireActive()
    const picksLeft = Math.max(0, DAILY - picksUsed)
    if (!p.hasLocation) return { items: [], reason: "location_required", picksLeft, nextPicksAt: nextPicksAt() }
    if (picksLeft === 0) return { items: [], reason: "daily_limit_reached", picksLeft: 0, nextPicksAt: nextPicksAt() }
    const limit = Math.min(Number(query.get("limit")) || 10, picksLeft)
    const items = demoCards.filter((c) => !acted.has(c.userId)).slice(0, limit)
    return { items, reason: items.length ? null : "no_matches_in_range", picksLeft, nextPicksAt: nextPicksAt() }
  }),
  route("POST", "/dating/likes", ({ body }) => {
    decide(body.toUserId)
    return matchWith(body.toUserId)
  }),
  route("POST", "/dating/passes", ({ body }) => {
    decide(body.toUserId)
    received = received.filter((x) => x.profile.userId !== body.toUserId)
  }),
  route("POST", "/dating/intros", ({ body }) => {
    if (!body.message?.trim()) fail(400, "VALIDATION_FAILED", "message: must not be blank")
    if (acted.has(body.toUserId)) fail(409, "INTRO_ALREADY_SENT", "You already sent an intro.")
    decide(body.toUserId)
    return matchWith(body.toUserId)
  }),
  route("GET", "/dating/likes/received", ({ query }) => (requireActive(), paginate(received, query))),
  route("GET", "/dating/likes/received/count", () => (requireActive(), { count: received.length })),
  route(
    "GET",
    "/dating/intros/received",
    ({ query }) => (
      requireActive(),
      paginate(
        received.filter((r) => r.type === "intro"),
        query,
      )
    ),
  ),
  route("GET", "/dating/matches", ({ query }) => paginate(matches, query)),
  route("DELETE", "/dating/matches/:id", ({ params }) => {
    matches = matches.filter((m) => m.id !== params.id)
  }),

  // ── Admin ──
  route("GET", "/admin/reports", ({ query }) => {
    if (demoMe.role !== "admin") fail(403, "FORBIDDEN", "Admins only.")
    const status = query.get("status") ?? "open"
    return paginate(
      reports.filter((r) => r.report.status === status),
      query,
      20,
    )
  }),
  route("POST", "/admin/reports/:id/actions", ({ params, body }) => {
    const r = reports.find((x) => x.report.id === params.id) ?? fail(404, "NOT_FOUND", "Report not found.")
    const reviewed = r.report.status === "resolved" || r.report.status === "dismissed"
    if (reviewed && body.action !== "unsuspend") fail(422, "RULE_VIOLATION", "This report was already reviewed.")
    if (!["remove", "warn", "suspend", "unsuspend", "dismiss"].includes(body.action))
      fail(400, "VALIDATION_FAILED", "action must be one of: remove, warn, suspend, unsuspend, dismiss")
    const next: AdminReportResponse = {
      ...r,
      report: {
        ...r.report,
        status: body.action === "dismiss" ? "dismissed" : "resolved",
        resolutionNote: body.note ?? null,
        reviewedAt: new Date(DEMO_NOW_MS).toISOString(),
      },
    }
    reports = reports.map((x) => (x.report.id === r.report.id ? next : x))
    actions.unshift({
      id: `act-${actions.length + 1}`,
      action: `${body.action}_${body.action === "remove" ? "content" : body.action === "dismiss" ? "report" : "user"}`,
      targetType: r.report.targetType,
      targetId: r.report.targetId,
      note: body.note ?? null,
      adminId: users.me.id,
      createdAt: new Date(DEMO_NOW_MS).toISOString(),
    })
    return next
  }),
  // ── Admin V9 ──
  route("GET", "/admin/stats", () => {
    const open = reports.filter((r) => r.report.status === "open")
    const byReason: Record<string, number> = {}
    for (const r of open) byReason[r.report.reason] = (byReason[r.report.reason] ?? 0) + 1
    return {
      openReports: open.length,
      openReportsByReason: byReason,
      newUsersToday: 12,
      newUsers7d: 86,
      activeUsers24h: 1432,
      postsToday: 318,
      generatedAt: new Date(DEMO_NOW_MS).toISOString(),
    }
  }),
  route("GET", "/admin/users", ({ query }) => {
    const q = (query.get("q") ?? "").toLowerCase()
    const status = query.get("status")
    const verified = query.get("verified")
    const rows: AdminUserRowResponse[] = demoAdminUserIds()
      .filter((id, i, all) => all.indexOf(id) === i)
      .map((id) => userState(id))
      .filter((u): u is NonNullable<typeof u> => !!u)
      .map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        avatarUrl: avatarOf(u.id),
        role: u.role,
        status: (u.status === "deleted" ? "deactivated" : u.status) as AdminUserRowResponse["status"],
        verified: u.verified,
        suspendedUntil: u.suspendedUntil,
        deleteAfter: u.deleteAfter,
        followerCount: 120,
        postCount: 14,
        lastActiveAt: u.lastActiveAt,
        createdAt: u.createdAt,
      }))
      .filter(
        (u) =>
          (!q || [u.username, u.displayName, u.email].some((x) => x?.toLowerCase().includes(q))) &&
          (!status || (status === "deleting" ? !!u.deleteAfter : u.status === status)) &&
          (!verified || String(u.verified) === verified),
      )
    return paginate(rows, query)
  }),
  route("POST", "/admin/users/:id/actions", ({ params, body }) => {
    const u = userState(params.id) ?? fail(404, "NOT_FOUND", "User not found.")
    switch (body?.action) {
      case "suspend":
        u.status = "suspended"
        u.suspendedUntil = body.suspendedUntil ?? null
        break
      case "unsuspend":
        if (u.status !== "suspended") fail(422, "RULE_VIOLATION", "This account is not suspended.")
        u.status = "active"
        u.suspendedUntil = null
        break
      case "verify":
        u.verified = true
        u.verifiedAt = new Date(DEMO_NOW_MS).toISOString()
        break
      case "unverify":
        u.verified = false
        u.verifiedAt = null
        break
      case "warn":
      case "force_logout":
        break
      default:
        fail(
          400,
          "VALIDATION_FAILED",
          "action must be one of: warn, suspend, unsuspend, verify, unverify, force_logout",
        )
    }
    actions.unshift({
      id: `act-${actions.length + 1}`,
      action: body.action === "force_logout" ? "force_logout" : `${body.action}_user`,
      targetType: "user",
      targetId: u.id,
      note: body.note ?? null,
      adminId: users.me.id,
      createdAt: new Date(DEMO_NOW_MS).toISOString(),
    })
    return { ...u, actions: actions.filter((a) => a.targetId === u.id) }
  }),
  route("GET", "/admin/actions", ({ query }) =>
    paginate(
      actions.map((a) => ({
        id: a.id,
        action: a.action,
        admin: users.me,
        targetType: a.targetType,
        targetId: a.targetId,
        targetUser: summaryOf(a.targetId),
        reportId: null,
        note: a.note,
        createdAt: a.createdAt,
      })),
      query,
    ),
  ),
  route("GET", "/admin/users/:id", ({ params }) => {
    const u = userState(params.id) ?? fail(404, "NOT_FOUND", "User not found.")
    return { ...u, actions: actions.filter((a) => a.targetId === params.id) }
  }),
]
