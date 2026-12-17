import type { ReactionEmoji } from "@/types/api"

/** The seven Zolie reactions, in picker order. The API sends and stores the emoji itself. 🙏 = sampeah. */
export const REACTIONS: { emoji: ReactionEmoji; label: string; labelKm: string }[] = [
  { emoji: "🙏", label: "Sampeah", labelKm: "សំពះ" },
  { emoji: "💜", label: "Love", labelKm: "ស្រលាញ់" },
  { emoji: "😂", label: "Haha", labelKm: "សើច" },
  { emoji: "🔥", label: "Fire", labelKm: "ក្តៅ" },
  { emoji: "👏", label: "Clap", labelKm: "ទះដៃ" },
  { emoji: "😍", label: "Adore", labelKm: "ចូលចិត្ត" },
  { emoji: "😮", label: "Wow", labelKm: "អស្ចារ្យ" },
]

/** Default reaction for a plain "like" tap */
export const DEFAULT_REACTION: ReactionEmoji = "💜"

export const reactionLabel = (e: ReactionEmoji | null | undefined) =>
  REACTIONS.find((r) => r.emoji === e)?.label ?? "Love"
