/**
 * The editing pipeline, used both for the live preview (main thread, small copy) and for the final
 * render (Web Worker + OffscreenCanvas when available). Pure functions over canvases and pixel buffers.
 */
import type { AspectPreset, CropRect, FilterId, PhotoAdjustments, PhotoEdits, Rotation } from "./types"

// ── Filters ────────────────────────────────────────────────────────

interface FilterRecipe {
  adjust: Partial<PhotoAdjustments>
  /** Colour wash, 0…1 amount */
  tint?: [number, number, number, number]
}

/** Cambodia-themed looks. Values are added to the person's own adjustments, scaled by filterStrength. */
export const FILTERS: { id: FilterId; en: string; km: string; recipe: FilterRecipe }[] = [
  { id: "none", en: "Original", km: "ដើម", recipe: { adjust: {} } },
  {
    id: "angkor",
    en: "Angkor",
    km: "អង្គរ",
    recipe: { adjust: { warmth: 35, contrast: 12, saturation: 8, vignette: 25 }, tint: [255, 196, 120, 0.08] },
  },
  {
    id: "mekong",
    en: "Mekong",
    km: "មេគង្គ",
    recipe: { adjust: { warmth: -20, saturation: 12, contrast: 6 }, tint: [40, 160, 170, 0.08] },
  },
  {
    id: "kampot",
    en: "Kampot",
    km: "កំពត",
    recipe: { adjust: { warmth: 18, fade: 22, saturation: -8, brightness: 6 } },
  },
  { id: "siemreap", en: "Siem Reap", km: "សៀមរាប", recipe: { adjust: { contrast: 22, saturation: 18, warmth: 10 } } },
  {
    id: "tonle",
    en: "Tonle",
    km: "ទន្លេ",
    recipe: { adjust: { warmth: -30, fade: 12, brightness: 4 }, tint: [90, 130, 220, 0.07] },
  },
  {
    id: "monsoon",
    en: "Monsoon",
    km: "មូសុង",
    recipe: { adjust: { saturation: -35, contrast: 10, fade: 18, warmth: -10 } },
  },
  { id: "bokor", en: "Bokor", km: "បូកគោ", recipe: { adjust: { saturation: -100, contrast: 18, vignette: 30 } } },
  {
    id: "lotus",
    en: "Lotus",
    km: "ផ្កាឈូក",
    recipe: { adjust: { brightness: 8, saturation: 6, fade: 10 }, tint: [244, 63, 110, 0.07] },
  },
  { id: "kep", en: "Kep", km: "កែប", recipe: { adjust: { brightness: 10, warmth: 12, saturation: 14, fade: 6 } } },
  {
    id: "mondulkiri",
    en: "Mondulkiri",
    km: "មណ្ឌលគិរី",
    recipe: { adjust: { warmth: -6, contrast: 14, saturation: 20, vignette: 18 }, tint: [22, 163, 74, 0.05] },
  },
]

const recipeOf = (id: FilterId) => FILTERS.find((f) => f.id === id)?.recipe ?? FILTERS[0].recipe

/** The person's adjustments plus the filter's, scaled by strength. */
export function effectiveAdjustments(e: Pick<PhotoEdits, "filter" | "filterStrength" | "adjust">) {
  const r = recipeOf(e.filter)
  const k = e.filterStrength / 100
  const out = { ...e.adjust }
  for (const key of Object.keys(r.adjust) as (keyof PhotoAdjustments)[]) out[key] += (r.adjust[key] ?? 0) * k
  return { adjust: out, tint: r.tint ? ([r.tint[0], r.tint[1], r.tint[2], r.tint[3] * k] as const) : null }
}

// ── Geometry ───────────────────────────────────────────────────────

export const ASPECTS: Record<Exclude<AspectPreset, "original">, number> = { "1:1": 1, "4:5": 4 / 5, "16:9": 16 / 9 }

/** Size of the photo after rotation. */
export function orientedSize(w: number, h: number, rotate: Rotation) {
  return rotate === 90 || rotate === 270 ? { w: h, h: w } : { w, h }
}

export function aspectValue(aspect: AspectPreset, ow: number, oh: number) {
  return aspect === "original" ? ow / oh : ASPECTS[aspect]
}

/**
 * The crop for an aspect, a zoom (1 = largest frame that fits) and a centre (0…1), clamped inside the photo.
 * Returned normalised to the oriented photo.
 */
export function cropFor(aspect: number, ow: number, oh: number, zoom: number, cx: number, cy: number): CropRect {
  let w = ow
  let h = ow / aspect
  if (h > oh) {
    h = oh
    w = oh * aspect
  }
  w /= Math.max(1, zoom)
  h /= Math.max(1, zoom)
  const nw = w / ow
  const nh = h / oh
  const x = Math.min(1 - nw, Math.max(0, cx - nw / 2))
  const y = Math.min(1 - nh, Math.max(0, cy - nh / 2))
  return { x, y, width: nw, height: nh }
}

/** Crop in pixels of the oriented photo. */
export function cropPixels(crop: CropRect | null, ow: number, oh: number) {
  const c = crop ?? { x: 0, y: 0, width: 1, height: 1 }
  return { x: c.x * ow, y: c.y * oh, w: Math.max(1, c.width * ow), h: Math.max(1, c.height * oh) }
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type AnyCanvas = HTMLCanvasElement | OffscreenCanvas

/**
 * Draws `source` (natural size sw×sh) rotated, flipped and cropped onto `canvas`, scaled so the longest
 * side is at most `maxSide` (never upscaled beyond the crop's own pixels × `upscale`).
 */
export function drawGeometry(
  canvas: AnyCanvas,
  source: CanvasImageSource,
  sw: number,
  sh: number,
  edits: Pick<PhotoEdits, "rotate" | "flipH" | "crop">,
  maxSide: number,
) {
  const { w: ow, h: oh } = orientedSize(sw, sh, edits.rotate)
  const c = cropPixels(edits.crop, ow, oh)
  const scale = Math.min(1, maxSide / Math.max(c.w, c.h))
  const w = Math.max(1, Math.round(c.w * scale))
  const h = Math.max(1, Math.round(c.h * scale))
  // Re-assigning a size reallocates the backing store even when it's unchanged: only resize when it changes
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  // Software-backed: the pixel pass reads the canvas back (getImageData) on every preview frame, and a GPU
  // canvas would stall on each readback. (Context options only apply on the first getContext call.)
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as Ctx
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.scale(scale, scale)
  ctx.translate(-c.x, -c.y)
  // Flip in oriented space
  if (edits.flipH) {
    ctx.translate(ow, 0)
    ctx.scale(-1, 1)
  }
  // Rotate the source into oriented space
  if (edits.rotate === 90) {
    ctx.translate(ow, 0)
    ctx.rotate(Math.PI / 2)
  } else if (edits.rotate === 180) {
    ctx.translate(ow, oh)
    ctx.rotate(Math.PI)
  } else if (edits.rotate === 270) {
    ctx.translate(0, oh)
    ctx.rotate((3 * Math.PI) / 2)
  }
  ctx.drawImage(source, 0, 0, sw, sh)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  return ctx
}

// ── Pixels ─────────────────────────────────────────────────────────

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v)

/** Colour adjustments, filter tint, fade, vignette and sharpen, in place. */
export function applyPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  edits: Pick<PhotoEdits, "filter" | "filterStrength" | "adjust">,
) {
  const { adjust: a, tint } = effectiveAdjustments(edits)
  const b = (a.brightness / 100) * 0.35 * 255
  const c = 1 + a.contrast / 100
  const s = 1 + a.saturation / 100
  const warm = (a.warmth / 100) * 0.1 * 255
  const fade = Math.max(0, Math.min(1, a.fade / 100))
  const vig = Math.max(0, Math.min(1, a.vignette / 100))
  const plain = b === 0 && c === 1 && s === 1 && warm === 0 && fade === 0 && vig === 0 && !tint && a.sharpen <= 0
  if (plain) return

  const cx = width / 2
  const cy = height / 2
  const maxD = Math.hypot(cx, cy)
  const tr = tint?.[0] ?? 0
  const tg = tint?.[1] ?? 0
  const tb = tint?.[2] ?? 0
  const ta = tint?.[3] ?? 0
  for (let y = 0; y < height; y++) {
    const dy = y - cy
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      let r = data[i]
      let g = data[i + 1]
      let bl = data[i + 2]
      // brightness, contrast
      r = (r + b - 128) * c + 128
      g = (g + b - 128) * c + 128
      bl = (bl + b - 128) * c + 128
      // saturation
      const lum = 0.299 * r + 0.587 * g + 0.114 * bl
      r = lum + (r - lum) * s
      g = lum + (g - lum) * s
      bl = lum + (bl - lum) * s
      // warmth
      r += warm
      bl -= warm
      // tint
      if (ta > 0) {
        r += (tr - r) * ta
        g += (tg - g) * ta
        bl += (tb - bl) * ta
      }
      // fade: lift the blacks, soften the whites
      if (fade > 0) {
        r = r * (1 - fade * 0.22) + fade * 30
        g = g * (1 - fade * 0.22) + fade * 30
        bl = bl * (1 - fade * 0.22) + fade * 34
      }
      // vignette
      if (vig > 0) {
        const d = Math.hypot(x - cx, dy) / maxD
        const t = d <= 0.45 ? 0 : Math.min(1, (d - 0.45) / 0.55)
        const k = 1 - vig * 0.65 * t * t * (3 - 2 * t)
        r *= k
        g *= k
        bl *= k
      }
      data[i] = clamp255(r)
      data[i + 1] = clamp255(g)
      data[i + 2] = clamp255(bl)
    }
  }
  if (a.sharpen > 0) sharpen(data, width, height, a.sharpen / 100)
}

/** Unsharp mask with a 3×3 kernel. */
function sharpen(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const src = new Uint8ClampedArray(data)
  const k = amount * 0.9
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4
      for (let ch = 0; ch < 3; ch++) {
        const v = src[i + ch]
        const n = src[i - 4 + ch] + src[i + 4 + ch] + src[i - width * 4 + ch] + src[i + width * 4 + ch]
        data[i + ch] = clamp255(v + k * (4 * v - n))
      }
    }
  }
}

/** Geometry + pixels onto `canvas`. */
export function renderToCanvas(
  canvas: AnyCanvas,
  source: CanvasImageSource,
  sw: number,
  sh: number,
  edits: PhotoEdits,
  maxSide: number,
) {
  const ctx = drawGeometry(canvas, source, sw, sh, edits, maxSide)
  const { adjust } = effectiveAdjustments(edits)
  const needsPixels =
    edits.filter !== "none" || (Object.keys(adjust) as (keyof PhotoAdjustments)[]).some((k) => adjust[k] !== 0)
  if (!needsPixels) return
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  applyPixels(img.data, canvas.width, canvas.height, edits)
  ctx.putImageData(img, 0, 0)
}

/** "beach.heic" → "beach.jpg" */
export function renamed(name: string, type: string) {
  const ext = type === "image/webp" ? "webp" : "jpg"
  const base = name.replace(/\.[^.]+$/, "") || "photo"
  return `${base}.${ext}`
}
