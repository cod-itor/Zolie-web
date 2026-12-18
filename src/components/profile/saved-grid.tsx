"use client"

/**
 * Own "Saved" tab: GET /me/saved?type=post|reel (cursor), with a "Save to collection" button on each tile
 * (SaveToCollectionDialog → PUT /me/collections/{id}/items).
 */
import { useState } from "react"
import { Bookmark, FolderPlus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import type { PostResponse, ReelResponse } from "@/types/api"

import { SaveToCollectionDialog } from "./collection-picker"
import { TileRowSkeleton } from "./page-skeletons"
import { GridSkeleton, PostTile, ReelTile } from "./profile-grid"
import { accountKeys } from "./profile-utils"
import { useEntrance } from "./use-entrance"

export function SavedGrid() {
  const { t, locale } = useLocale()
  const [type, setType] = useState<"post" | "reel">("post")
  const posts = useCursorList<PostResponse>(
    type === "post" ? accountKeys.saved("post") : null,
    (cursor) =>
      api.me.saved("post", { cursor, limit: 24 }) as Promise<{ items: PostResponse[]; nextCursor: string | null }>,
  )
  const reels = useCursorList<ReelResponse>(
    type === "reel" ? accountKeys.saved("reel") : null,
    (cursor) =>
      api.me.saved("reel", { cursor, limit: 24 }) as Promise<{ items: ReelResponse[]; nextCursor: string | null }>,
  )
  const list = type === "post" ? posts : reels
  const firstLoad = useEntrance(!list.isLoading && list.items.length > 0, list.items.length > 0)

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <SegmentedTabs<"post" | "reel">
          ariaLabel={t({ en: "Saved type", km: "ប្រភេទ" })}
          value={type}
          onChange={setType}
          items={[
            { id: "post", lang: locale, label: t({ en: "Posts", km: "ការបង្ហោះ" }) },
            { id: "reel", lang: locale, label: t({ en: "Clips", km: "ក្លីប" }) },
          ]}
        />
        <p className="text-caption text-faint">{t({ en: "Only you can see what you save", km: "មានតែអ្នកទេដែលឃើញ" })}</p>
      </div>

      {list.isLoading ? (
        <GridSkeleton tall={type === "reel"} count={type === "reel" ? 6 : 9} />
      ) : list.error && list.items.length === 0 ? (
        <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <EmptyState
          className="animate-fade-in"
          icon={<Bookmark />}
          title={t({ en: "Nothing saved yet", km: "មិនទាន់មានអ្វីរក្សាទុក" })}
          description={t({
            en: "Tap the bookmark on a post or clip to keep it here.",
            km: "ចុចរូបចំណាំលើការបង្ហោះ ឬក្លីប ដើម្បីរក្សាទុកនៅទីនេះ។",
          })}
        />
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3">
            {type === "post"
              ? posts.items.map((p, i) => (
                  <PostTile
                    key={p.id}
                    post={p}
                    priority={i < 3}
                    style={staggerStyle(i, firstLoad)}
                    onExpired={() => void posts.refresh()}
                    action={<AddToCollection item={{ postId: p.id }} />}
                  />
                ))
              : reels.items.map((r, i) => (
                  <ReelTile
                    key={r.id}
                    reel={r}
                    priority={i < 3}
                    style={staggerStyle(i, firstLoad)}
                    onExpired={() => void reels.refresh()}
                    action={<AddToCollection item={{ reelId: r.id }} />}
                  />
                ))}
          </ul>
          <ListFooter list={list} skeleton={<TileRowSkeleton tall={type === "reel"} />} />
        </>
      )}
    </>
  )
}

function AddToCollection({ item }: { item: { postId?: string; reelId?: string } }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="glass"
        size="icon-sm"
        className="press bg-black/45 opacity-100 transition-opacity duration-micro focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        aria-label={t({ en: "Save to collection", km: "រក្សាទុកក្នុងបណ្តុំ" })}
        onClick={() => setOpen(true)}
      >
        <FolderPlus />
      </Button>
      <SaveToCollectionDialog target={item} open={open} onOpenChange={setOpen} />
    </>
  )
}
