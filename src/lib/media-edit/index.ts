/**
 * Photo editing shared by the composer (posts) and Clips covers / stories.
 *   import { renderEdited, DEFAULT_EDITS, type PhotoEdits } from "@/lib/media-edit"
 * The editor UI is src/components/media-editor/photo-editor.tsx (load it with a dynamic import).
 */
export * from "./types"
export { renderEdited } from "./render"
export { ASPECTS, FILTERS, aspectValue, cropFor, effectiveAdjustments, orientedSize, renderToCanvas } from "./pipeline"
