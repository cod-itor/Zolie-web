/**
 * Media upload in the 3 steps ZolieAPI expects:
 *   1. POST /media/upload-url {kind, mimeType, sizeBytes, purpose, durationMs?, width?, height?}
 *   2. PUT the file to the presigned uploadUrl with the same Content-Type (no Authorization header)
 *   3. POST /media/{id}/complete
 * Returns the media id to attach (post mediaIds, avatarMediaId, coverMediaId, …).
 */
import type { MediaKind, MediaPurpose, MediaResponse } from "@/types/api"

import { UPLOAD_LIMITS, USE_MOCKS } from "./config"
import { media } from "./endpoints"
import { ApiError } from "./errors"

export interface UploadedMedia {
  mediaId: string
  media: MediaResponse
  /** Local preview URL (object URL) for showing the file before the server copy is ready */
  previewUrl: string
  kind: MediaKind
  width?: number
  height?: number
  durationMs?: number
}

export function kindOf(file: File): MediaKind | null {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  if (file.type.startsWith("audio/")) return "audio"
  return null
}

const LIMIT: Record<MediaKind, number> = {
  image: UPLOAD_LIMITS.imageBytes,
  audio: UPLOAD_LIMITS.audioBytes,
  video: UPLOAD_LIMITS.videoBytes,
}

const MB = (n: number) => `${Math.round(n / 1024 / 1024)} MB`

/** Throws a friendly ApiError when the file breaks a backend limit, before anything is uploaded. */
export function checkFile(file: File, purpose: MediaPurpose, durationMs?: number) {
  const kind = kindOf(file)
  if (!kind) throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "This file type isn’t supported.")
  if (file.size > LIMIT[kind]) {
    throw new ApiError(413, "FILE_TOO_LARGE", `This ${kind} is too big. The limit is ${MB(LIMIT[kind])}.`)
  }
  if (purpose === "reel" && durationMs && durationMs > UPLOAD_LIMITS.reelMaxMs) {
    throw new ApiError(422, "RULE_VIOLATION", "Clips can be up to 90 seconds long.")
  }
  return kind
}

/** Reads width/height (images, videos) and duration (video, audio) in the browser. */
export async function probeFile(file: File): Promise<{ width?: number; height?: number; durationMs?: number }> {
  const url = URL.createObjectURL(file)
  try {
    if (file.type.startsWith("image/")) {
      const img = new Image()
      img.src = url
      await img.decode()
      return { width: img.naturalWidth, height: img.naturalHeight }
    }
    if (file.type.startsWith("video/") || file.type.startsWith("audio/")) {
      const el = document.createElement(file.type.startsWith("video/") ? "video" : "audio")
      el.preload = "metadata"
      el.src = url
      await new Promise<void>((resolve, reject) => {
        el.onloadedmetadata = () => resolve()
        el.onerror = () => reject(new Error("metadata"))
        setTimeout(resolve, 4000)
      })
      const v = el as HTMLVideoElement
      return {
        durationMs: Number.isFinite(el.duration) ? Math.max(1, Math.round(el.duration * 1000)) : undefined,
        width: v.videoWidth || undefined,
        height: v.videoHeight || undefined,
      }
    }
  } catch {
    // Not fatal: the backend accepts uploads without dimensions
  } finally {
    URL.revokeObjectURL(url)
  }
  return {}
}

function putFile(url: string, file: File, onProgress?: (fraction: number) => void, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", url)
    xhr.setRequestHeader("Content-Type", file.type)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new ApiError(xhr.status, "STORAGE_UNAVAILABLE", `Upload failed (${xhr.status})`))
    xhr.onerror = () => reject(new ApiError(0, "NETWORK_ERROR", "Upload failed"))
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"))
    signal?.addEventListener("abort", () => xhr.abort())
    xhr.send(file)
  })
}

export async function uploadMedia(
  file: File,
  purpose: MediaPurpose,
  { onProgress, signal }: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<UploadedMedia> {
  const meta = await probeFile(file)
  const kind = checkFile(file, purpose, meta.durationMs)
  const previewUrl = URL.createObjectURL(file)

  if (USE_MOCKS) {
    for (const f of [0.25, 0.6, 1]) {
      await new Promise((r) => setTimeout(r, 180))
      onProgress?.(f)
    }
    const id = `demo-media-${Date.now()}`
    return {
      mediaId: id,
      media: { id, kind, purpose, status: "ready", url: previewUrl },
      previewUrl,
      kind,
      ...meta,
    }
  }

  const ticket = await media.uploadUrl({
    kind,
    mimeType: file.type,
    sizeBytes: file.size,
    purpose,
    ...(meta.durationMs ? { durationMs: meta.durationMs } : {}),
    ...(meta.width ? { width: Math.min(meta.width, 20000) } : {}),
    ...(meta.height ? { height: Math.min(meta.height, 20000) } : {}),
  })
  onProgress?.(0)
  await putFile(ticket.uploadUrl, file, onProgress, signal)
  const done = await media.complete(ticket.mediaId)
  onProgress?.(1)
  return { mediaId: ticket.mediaId, media: done, previewUrl, kind, ...meta }
}

/** Polls GET /media/{id} until a video/audio finished processing (or failed). */
export async function waitForMedia(id: string, { timeoutMs = 120_000, intervalMs = 2_000 } = {}) {
  const until = Date.now() + timeoutMs
  for (;;) {
    const m = await media.get(id)
    if (m.status === "ready" || m.status === "failed") return m
    if (Date.now() > until) return m
    await new Promise((r) => setTimeout(r, intervalMs))
  }
}
