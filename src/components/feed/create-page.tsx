"use client"

import { useSearchParams } from "next/navigation"

import { useLocale } from "@/lib/i18n/locale"
import type { PostType } from "@/types/api"

import { CreatePostForm } from "./create-post-form"

const TYPES: PostType[] = ["text", "photo", "carousel", "video", "poll", "audio"]

/** /create (optionally /create?type=poll and/or ?caption=%23food%20). */
export function CreatePage() {
  const { t, locale } = useLocale()
  const params = useSearchParams()
  const asked = params.get("type") as PostType | null
  const type = asked && TYPES.includes(asked) ? asked : "photo"
  const caption = params.get("caption")?.slice(0, 200) ?? undefined
  return (
    <div className="animate-enter rounded-[32px] md:border md:border-line md:bg-surface md:p-8 md:shadow-md">
      <h1 lang={locale} className="mb-6 hidden text-h3 md:block">
        {t({ en: "New post", km: "ការបង្ហោះថ្មី" })}
      </h1>
      <CreatePostForm key={`${type}-${caption ?? ""}`} initialType={type} initialCaption={caption} />
    </div>
  )
}
