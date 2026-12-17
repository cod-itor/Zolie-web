import type { ReactionType } from "@/types/api"

/** The seven Zolie reactions, in picker order. 🙏 = sampeah. */
export const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: "SAMPEAH", emoji: "🙏", label: "Sampeah" },
  { type: "LOVE", emoji: "💜", label: "Love" },
  { type: "HAHA", emoji: "😂", label: "Haha" },
  { type: "FIRE", emoji: "🔥", label: "Fire" },
  { type: "CLAP", emoji: "👏", label: "Clap" },
  { type: "ADORE", emoji: "😍", label: "Adore" },
  { type: "WOW", emoji: "😮", label: "Wow" },
]

export const reactionEmoji = (t: ReactionType) => REACTIONS.find((r) => r.type === t)?.emoji ?? "💜"
export const reactionLabel = (t: ReactionType) => REACTIONS.find((r) => r.type === t)?.label ?? "Love"
