/// <reference lib="webworker" />
/**
 * Final render off the main thread: decode (EXIF orientation applied), rotate/flip/crop, downscale,
 * filters + adjustments, encode. Re-encoding through a canvas drops all metadata (EXIF, GPS).
 */
import { renderToCanvas } from "./pipeline"
import type { PhotoEdits } from "./types"

interface Job {
  id: number
  file: Blob
  edits: PhotoEdits
  maxSide: number
  type: "image/jpeg" | "image/webp"
  quality: number
  maxBytes: number
}

self.onmessage = async (e: MessageEvent<Job>) => {
  const { id, file, edits, maxSide, type, quality, maxBytes } = e.data
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const canvas = new OffscreenCanvas(1, 1)
    renderToCanvas(canvas, bitmap, bitmap.width, bitmap.height, edits, maxSide)
    bitmap.close()
    let q = quality
    let blob = await canvas.convertToBlob({ type, quality: q })
    while (blob.size > maxBytes && q > 0.4) {
      q -= 0.1
      blob = await canvas.convertToBlob({ type, quality: q })
    }
    ;(self as unknown as Worker).postMessage({ id, blob })
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) })
  }
}
