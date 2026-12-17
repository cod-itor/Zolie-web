"use client"

import Link from "next/link"
import { Heart, SlidersHorizontal } from "lucide-react"

import { CountBadge } from "@/components/shared/bits"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { snehKeys } from "./sneh-data"
import { useEligibility } from "./sneh-gate"

type Tab = "picks" | "likes" | "matches" | "profile"

const TABS: { id: Tab; label: Copy; href: string }[] = [
  { id: "picks", label: { en: "Today’s picks", km: "ការជ្រើសរើសថ្ងៃនេះ" }, href: "/sneh" },
  { id: "likes", label: { en: "Likes you", km: "ចូលចិត្តអ្នក" }, href: "/sneh/likes" },
  { id: "matches", label: { en: "Matches", km: "ការផ្គូផ្គង" }, href: "/sneh/matches" },
  { id: "profile", label: { en: "My dating profile", km: "ប្រវត្តិរូបណាត់ជួប" }, href: "/sneh/profile" },
]

/** Sneh title + section tabs (Figma: Sneh · header). Likes count: GET /dating/likes/received/count (last 7 days). */
export function SnehHeader({ active }: { active: Tab }) {
  const { t, locale } = useLocale()
  const eligibility = useEligibility()
  const count = useApi(eligibility.data?.eligible ? snehKeys.likesCount : null, () => api.dating.receivedLikesCount())
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)] text-white shadow-brand">
          <Heart className="size-6 fill-current" />
        </span>
        <div className="mr-auto min-w-0">
          <h1 className="flex items-center gap-2 text-h2">
            Sneh{" "}
            <span lang="km" className="font-khmer text-km-title font-normal text-muted-foreground">
              ស្នេហ៍
            </span>
            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-label-s text-danger">18+</span>
          </h1>
          <p lang={locale} className="truncate text-body-s text-muted-foreground">
            {t({ en: "Dating, kept separate from your main profile", km: "ការណាត់ជួប ដាច់ដោយឡែកពីប្រវត្តិរូបចម្បង" })}
          </p>
        </div>
        <Link
          href="/sneh/setup?step=preferences"
          aria-label={t({ en: "Preferences", km: "ចំណូលចិត្ត" })}
          className="flex size-10 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:shadow-focus"
        >
          <SlidersHorizontal className="size-5" />
        </Link>
      </div>
      <nav aria-label="Sneh" className="-mx-4 mt-5 scrollbar-none flex gap-1.5 overflow-x-auto px-4">
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            lang={locale}
            aria-current={active === tab.id ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 press items-center gap-2 rounded-full px-4 text-label-l transition-colors duration-micro outline-none focus-visible:shadow-focus",
              active === tab.id
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            {t(tab.label)}
            {tab.id === "likes" && (
              <CountBadge
                count={count.data?.count ?? 0}
                className="h-[18px] min-w-[18px] animate-pop px-1 text-[11px]"
              />
            )}
          </Link>
        ))}
      </nav>
    </>
  )
}
