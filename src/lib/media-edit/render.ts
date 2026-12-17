"use client"

/**
 * renderEdited(file, edits): bakes the edits into a new image file ready for uploadMedia().
 *   - EXIF orientation applied (decoded with imageOrientation: "from-image")
 *   - all metadata dropped, including GPS (the pixels are re-encoded through a canvas)
 *   - longest side ≤ 2048 px, JPEG (or WebP) under 10 MB
 * Runs in a Web Worker with OffscreenCanvas when the browser has both; otherwise on the main thread.
 */
import { renamed, renderToCanvas } from "./pipeline"
import type { PhotoEdits, RenderOptions } from "./types"

type Result = { id: number; blob?: Blob; error?: string }

let worker: Worker | null = null
let seq = 0
const pending = new Map<number, (r: Result) => void>()

function getWorker(): Worker | null {
  if (worker) return worker
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return null
  try {
    worker = new Worker(new URL("./render.worker.ts", import.meta.url), { type: "module" })
    worker.onmessage = (e: MessageEvent<Result>) => {
      pending.get(e.data.id)?.(e.data)
      pending.delete(e.data.id)
    }
    worker.onerror = () => {
      // A broken worker: fail the jobs in flight and use the main thread from now on
      for (const [id, done] of pending) done({ id, error: "worker failed" })
      pending.clear()
      worker?.terminate()
      worker = null
      workerBroken = true
    }
    return worker
  } catch {
    return null
  }
}
let workerBroken = false

async function onMainThread(file: File, edits: PhotoEdits, o: Required<RenderOptions>): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  const canvas = document.createElement("canvas")
  renderToCanvas(canvas, bitmap, bitmap.width, bitmap.height, edits, o.maxSide)
  bitmap.close()
  const encode = (q: number) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), o.type, q),
    )
  let q = o.quality
  let blob = await encode(q)
  while (blob.size > o.maxBytes && q > 0.4) {
    q -= 0.1
    blob = await encode(q)
  }
  return blob
}

export async function renderEdited(file: File, edits: PhotoEdits, opts: RenderOptions = {}): Promise<File> {
  const o: Required<RenderOptions> = {
    maxSide: opts.maxSide ?? 2048,
    type: opts.type ?? "image/jpeg",
    quality: opts.quality ?? 0.9,
    maxBytes: opts.maxBytes ?? 10 * 1024 * 1024,
  }
  const w = workerBroken ? null : getWorker()
  let blob: Blob
  if (w) {
    const id = ++seq
    const res = await new Promise<Result>((resolve) => {
      pending.set(id, resolve)
      w.postMessage({ id, file, edits, ...o })
    })
    blob = res.blob ?? (await onMainThread(file, edits, o))
  } else {
    blob = await onMainThread(file, edits, o)
  }
  return new File([blob], renamed(file.name, o.type), { type: o.type, lastModified: Date.now() })
}
