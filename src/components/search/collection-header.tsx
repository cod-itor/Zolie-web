import Image from "next/image"
import Link from "next/link"
import { Hash, Play, Plus, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function TabsRow({ tabs }: { tabs: string[] }) {
  return (
    <div role="tablist" className="mt-6 flex gap-4 border-b border-line">
      {tabs.map((t, i) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={i === 0}
          className={cn(
            "-mb-px border-b-2 px-1 pb-2.5 text-title-s",
            i === 0 ? "border-primary" : "border-transparent text-muted-foreground",
          )}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

export function PhotoGrid({ imgs }: { imgs: string[] }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3">
      {imgs.map((img, i) => (
        <li key={img + i}>
          <Link
            href="/post/p_angkor"
            className="group relative block aspect-square overflow-hidden rounded-[18px] outline-none focus-visible:shadow-focus"
          >
            <Image
              src={`/images/photos/${img}.webp`}
              alt=""
              fill
              sizes="(min-width: 768px) 280px, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {i % 4 === 3 && (
              <span className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white">
                <Play className="size-3 fill-current" />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function HashtagHeader({
  tag,
  posts,
  clips,
  where,
}: {
  tag: string
  posts: string
  clips: string
  where: string
}) {
  return (
    <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
      <span className="flex size-[100px] shrink-0 items-center justify-center rounded-[24px] bg-sunrise text-white sm:size-[120px]">
        <Hash className="size-12" />
      </span>
      <div>
        <h1 className="text-h1" lang={/[\u1780-\u17FF]/.test(tag) ? "km" : undefined}>
          #{tag}
        </h1>
        <p className="mt-1 text-body-s text-muted-foreground">
          {posts} posts · {clips} clips · trending in {where}
        </p>
        <div className="mt-3 flex gap-2">
          <Button>
            <Plus /> Follow hashtag
          </Button>
          <Button variant="secondary" size="icon" aria-label="Share hashtag" className="bg-subtle text-foreground">
            <Send />
          </Button>
        </div>
      </div>
    </section>
  )
}
