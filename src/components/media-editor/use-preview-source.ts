"use client"

/**
 * A downscaled, orientation-corrected copy of a photo for the live preview (long side ≤ 1280 px), plus a
 * tiny one for filter thumbnails. Decoded once per file and cached for the editor session.
 */
import { useEffect, useState } from "react"

export interface PreviewSource {
  bitmap: ImageBitmap
  thumb: ImageBitmap
  width: number
  height: number
}

const cache = new WeakMap<File, Promise<PreviewSource>>()

async function decode(file: File): Promise<PreviewSource> {
  const full = await createImageBitmap(file, { imageOrientation: "from-image" })
  const scale = Math.min(1, 1280 / Math.max(full.width, full.height))
  const tscale = Math.min(1, 160 / Math.max(full.width, full.height))
  const opts = (s: number): ImageBitmapOptions => ({
    resizeWidth: Math.max(1, Math.round(full.width * s)),
    resizeHeight: Math.max(1, Math.round(full.height * s)),
    resizeQuality: "high",
  })
  const [bitmap, thumb] = await Promise.all([
    scale < 1 ? createImageBitmap(full, opts(scale)) : Promise.resolve(full),
    createImageBitmap(full, opts(tscale)),
  ])
  if (bitmap !== full) full.close()
  return { bitmap, thumb, width: bitmap.width, height: bitmap.height }
}

export function loadPreviewSource(file: File) {
  let p = cache.get(file)
  if (!p) {
    p = decode(file)
    cache.set(file, p)
  }
  return p
}

export function usePreviewSource(file: File | null) {
  const [state, setState] = useState<{ file: File; src: PreviewSource | null; error: boolean } | null>(null)
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) return
    let alive = true
    loadPreviewSource(file)
      .then((src) => alive && setState({ file, src, error: false }))
      .catch(() => alive && setState({ file, src: null, error: true }))
    return () => {
      alive = false
    }
  }, [file])
  return state && state.file === file ? state : null
}
