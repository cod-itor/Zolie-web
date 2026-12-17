"use client"

/**
 * Emoji picker for the chat composer. Loaded with next/dynamic only when the smiley is tapped.
 * A curated set (no dependency): recent first (this browser), then categories as tabs.
 */
import { useState } from "react"

import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

const RECENT_KEY = "zolie-recent-emoji"

const CATEGORIES: { id: string; label: Copy; icon: string; emoji: string[] }[] = [
  {
    id: "smileys",
    label: { en: "Smileys", km: "ស្នាមញញឹម" },
    icon: "😀",
    emoji:
      "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😋 😛 😜 🤪 😝 🤗 🤭 🤫 🤔 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 😴 😷 🤒 🥵 🥶 🥴 😵 🤯 🥳 😎 🤓 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠".split(
        " ",
      ),
  },
  {
    id: "people",
    label: { en: "Gestures", km: "កាយវិការ" },
    icon: "🙏",
    emoji:
      "🙏 👍 👎 👏 🙌 👐 🤲 🤝 ✌️ 🤞 🤟 🤘 👌 🤌 🤏 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐 🖖 👋 🤙 💪 🫶 ✍️ 🤳 💅 👀 🫡 🤷 🙋 🙇 🤦 💁 🙆 🙅".split(
        " ",
      ),
  },
  {
    id: "hearts",
    label: { en: "Hearts", km: "បេះដូង" },
    icon: "💜",
    emoji: "💜 ❤️ 🧡 💛 💚 💙 🩵 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ✨ 🔥 💯 🎉 🎊 🌟 ⭐ 💫".split(" "),
  },
  {
    id: "food",
    label: { en: "Food", km: "អាហារ" },
    icon: "🍜",
    emoji:
      "🍜 🍲 🍛 🍚 🍙 🍢 🥘 🍳 🥗 🥟 🍤 🍗 🍖 🥩 🌶️ 🥭 🍌 🍍 🥥 🍉 🍊 🍋 🍓 🍇 🍑 🍰 🧁 🍩 🍦 ☕ 🧋 🍵 🥤 🍺 🥂".split(
        " ",
      ),
  },
  {
    id: "travel",
    label: { en: "Places", km: "ទីកន្លែង" },
    icon: "🏝️",
    emoji: "🏝️ 🏖️ 🌅 🌄 🌇 🏯 🛕 ⛩️ 🏞️ 🌊 ⛰️ 🌴 🌳 🌸 🌺 🌼 🌙 ☀️ 🌧️ ⛈️ 🌈 🛵 🚗 🚌 🚲 ✈️ 🚤 ⛵ 🎒 📸".split(" "),
  },
  {
    id: "things",
    label: { en: "Things", km: "វត្ថុ" },
    icon: "🎵",
    emoji: "🎵 🎶 🎤 🎧 🎸 🥁 🎮 ⚽ 🏀 🏸 🏆 🎁 🎈 🎂 📚 ✏️ 💡 📱 💻 ⏰ 💰 🛍️ 🧧 🪷 🕯️ 📍 ✅ ❌ ❓ ❗".split(" "),
  },
]

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[]
  } catch {
    return []
  }
}

export default function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const { t, locale } = useLocale()
  const [recent, setRecent] = useState<string[]>(readRecent)
  const [tab, setTab] = useState(recent.length ? "recent" : CATEGORIES[0].id)
  const shown = tab === "recent" ? recent : (CATEGORIES.find((c) => c.id === tab)?.emoji ?? [])

  function pick(e: string) {
    onPick(e)
    const next = [e, ...recent.filter((x) => x !== e)].slice(0, 24)
    setRecent(next)
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {}
  }

  const tabs = [
    ...(recent.length ? [{ id: "recent", label: { en: "Recent", km: "ថ្មីៗ" }, icon: "🕘" }] : []),
    ...CATEGORIES,
  ]

  return (
    <div className="flex w-[300px] flex-col">
      <div
        className="flex gap-0.5 border-b border-line p-1"
        role="tablist"
        aria-label={t({ en: "Emoji", km: "អារម្មណ៍" })}
      >
        {tabs.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={tab === c.id}
            aria-label={t(c.label)}
            lang={locale}
            title={t(c.label)}
            onClick={() => setTab(c.id)}
            className={cn(
              "flex size-9 items-center justify-center rounded-[10px] text-[18px] outline-none hover:bg-subtle focus-visible:shadow-focus",
              tab === c.id && "bg-brand-soft",
            )}
          >
            {c.icon}
          </button>
        ))}
      </div>
      <div className="grid max-h-[240px] grid-cols-8 gap-0.5 overflow-y-auto overscroll-contain p-1.5">
        {shown.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => pick(e)}
            aria-label={e}
            className="flex size-[34px] press items-center justify-center rounded-[10px] text-[22px] outline-none hover:bg-subtle focus-visible:shadow-focus"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
