/**
 * Photo edits, shared by the post composer (area A) and Clips covers / stories (area B).
 * Edits are pure data: the original File is never touched until `renderEdited(file, edits)` bakes them
 * into a new JPEG/WebP (EXIF orientation applied, all metadata incl. GPS stripped, ≤ 2048 px, < 10 MB).
 */

/** Crop frame shapes. "original" keeps the (rotated) photo's own ratio. */
export type AspectPreset = "original" | "1:1" | "4:5" | "16:9"

/**
 * Crop rectangle in the *oriented* photo (after rotate + flip), normalised 0…1.
 * null = the whole photo (no crop).
 */
export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

/** Rotation in clockwise quarter turns. */
export type Rotation = 0 | 90 | 180 | 270

/** Adjustments. brightness / contrast / saturation / warmth: -100…100 (0 = unchanged). fade / vignette / sharpen: 0…100. */
export interface PhotoAdjustments {
  brightness: number
  contrast: number
  saturation: number
  warmth: number
  fade: number
  vignette: number
  sharpen: number
}

export type FilterId =
  "none" | "angkor" | "mekong" | "kampot" | "siemreap" | "tonle" | "monsoon" | "bokor" | "lotus" | "kep" | "mondulkiri"

export interface PhotoEdits {
  aspect: AspectPreset
  crop: CropRect | null
  rotate: Rotation
  flipH: boolean
  filter: FilterId
  /** 0…100, how strongly the filter applies */
  filterStrength: number
  adjust: PhotoAdjustments
  /** Description for screen readers (kept with the item; the API has no alt-text field yet) */
  altText: string
}

export const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  fade: 0,
  vignette: 0,
  sharpen: 0,
}

export const DEFAULT_EDITS: PhotoEdits = {
  aspect: "original",
  crop: null,
  rotate: 0,
  flipH: false,
  filter: "none",
  filterStrength: 100,
  adjust: DEFAULT_ADJUSTMENTS,
  altText: "",
}

/** True when the edits would change the pixels (alt text alone doesn't). */
export function hasPixelEdits(e: PhotoEdits) {
  return (
    e.crop !== null ||
    e.rotate !== 0 ||
    e.flipH ||
    e.filter !== "none" ||
    (Object.keys(e.adjust) as (keyof PhotoAdjustments)[]).some((k) => e.adjust[k] !== 0)
  )
}

/** One item the editor works on. Videos may be passed (carousels) — they can be reordered/removed, not edited. */
export interface EditorItem {
  id: string
  file: File
}

/** Options for baking edits into a file. */
export interface RenderOptions {
  /** Longest side in px (default 2048) */
  maxSide?: number
  /** Output type (default "image/jpeg") */
  type?: "image/jpeg" | "image/webp"
  /** 0…1 (default 0.9; lowered automatically to stay under maxBytes) */
  quality?: number
  /** Default 10 MB (the API's image limit) */
  maxBytes?: number
}
