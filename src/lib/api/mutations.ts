"use client"

/**
 * Write actions called from client components. In demo mode they resolve
 * immediately (the UI updates optimistically); with an API URL they hit ZolieAPI.
 */
import type { ReactionType } from "@/types/api"

import { apiFetch } from "./client"
import { USE_MOCKS } from "./config"

const ok = () => new Promise<void>((r) => setTimeout(r, 250))

export const reactToPost = (postId: string, type: ReactionType | null) =>
  USE_MOCKS
    ? ok()
    : apiFetch<void>(`/api/v1/posts/${postId}/reactions`, {
        method: type ? "PUT" : "DELETE",
        body: type ? { type } : undefined,
      })

export const savePost = (postId: string, saved: boolean) =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/posts/${postId}/save`, { method: saved ? "PUT" : "DELETE" })

export const votePoll = (postId: string, optionId: string) =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/posts/${postId}/poll/votes`, { method: "POST", body: { optionId } })

export const followUser = (userId: string, follow: boolean) =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/users/${userId}/follow`, { method: follow ? "PUT" : "DELETE" })

export const createPost = (payload: Record<string, unknown>) =>
  USE_MOCKS ? ok() : apiFetch<void>("/api/v1/posts", { method: "POST", body: payload })

export const addComment = (postId: string, text: string) =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/posts/${postId}/comments`, { method: "POST", body: { text } })

export const sendMessage = (conversationId: string, text: string) =>
  USE_MOCKS
    ? ok()
    : apiFetch<void>(`/api/v1/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { type: "TEXT", text },
      })

export const rsvpEvent = (eventId: string, rsvp: "GOING" | "INTERESTED" | null) =>
  USE_MOCKS
    ? ok()
    : apiFetch<void>(`/api/v1/events/${eventId}/rsvp`, {
        method: rsvp ? "PUT" : "DELETE",
        body: rsvp ? { rsvp } : undefined,
      })

export const snehDecision = (cardId: string, decision: "LIKE" | "PASS" | "INTRO", introMessage?: string) =>
  USE_MOCKS
    ? ok()
    : apiFetch<void>(`/api/v1/sneh/picks/${cardId}`, { method: "POST", body: { decision, introMessage } })

export const updateSettings = (patch: Record<string, unknown>) =>
  USE_MOCKS ? ok() : apiFetch<void>("/api/v1/settings", { method: "PATCH", body: patch })

export const submitReport = (payload: Record<string, unknown>) =>
  USE_MOCKS ? ok() : apiFetch<void>("/api/v1/reports", { method: "POST", body: payload })

export const authRequest = (path: string, body: Record<string, unknown>) =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/auth/${path}`, { method: "POST", body })

// ── Trust & Safety ─────────────────────────────────────────────────
export const moderateReport = (
  reportId: string,
  action: "REMOVE" | "WARN" | "SUSPEND" | "DISMISS",
  noteToUser: string,
) =>
  USE_MOCKS
    ? ok()
    : apiFetch<void>(`/api/v1/admin/reports/${reportId}/actions`, { method: "POST", body: { action, noteToUser } })

export const accountAction = (accountId: string, action: "UNSUSPEND" | "SUSPEND" | "SNEH_REMOVE") =>
  USE_MOCKS ? ok() : apiFetch<void>(`/api/v1/admin/accounts/${accountId}/actions`, { method: "POST", body: { action } })
