"use client"

/**
 * Own "Saved" tab: GET /me/saved?type=post|reel (cursor), with an "Add to collection" menu on each tile
 * (PUT /me/collections/{id}/items) and "New collection" inline.
 */
import { useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Bookmark, Check, FolderPlus, Plus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api, errorMessage } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import type { CollectionResponse, PostResponse, ReelResponse } from "@/types/api"

import { NewCollectionDialog } from "./collections"
import { GridSkeleton, PostTile, ReelTile } from "./profile-grid"
import { accountKeys, bumpCollection } from "./profile-utils"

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
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)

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
          <ListFooter list={list} />
        </>
      )}
    </>
  )
}

function AddToCollection({ item }: { item: { postId?: string; reelId?: string } }) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const [menuOpen, setMenuOpen] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [added, setAdded] = useState<string[]>([])
  const collections = useApi(menuOpen ? accountKeys.collections : null, () => api.collections.list())

  async function add(c: CollectionResponse) {
    setAdded((a) => [...a, c.id])
    void mutate<CollectionResponse[]>(accountKeys.collections, (l) => (l ? bumpCollection(l, c.id, 1) : l), {
      revalidate: false,
    })
    try {
      await api.collections.addItem(c.id, item)
      void mutate(accountKeys.collectionItems(c.id))
      toast.success(t({ en: `Added to ${c.name}`, km: `បានបន្ថែមទៅ ${c.name}` }))
    } catch (e) {
      setAdded((a) => a.filter((x) => x !== c.id))
      void mutate(accountKeys.collections)
      toast.error(t({ en: "Couldn’t add it", km: "មិនអាចបន្ថែមបានទេ" }), { description: errorMessage(e, locale) })
    }
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="glass"
            size="icon-sm"
            className="press bg-black/45 opacity-100 transition-opacity duration-micro focus-visible:opacity-100 aria-expanded:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            aria-label={t({ en: "Add to collection", km: "បន្ថែមទៅបណ្តុំ" })}
          >
            <FolderPlus />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[200px]" lang={locale}>
          <DropdownMenuLabel>{t({ en: "Add to collection", km: "បន្ថែមទៅបណ្តុំ" })}</DropdownMenuLabel>
          {collections.isLoading && (
            <DropdownMenuItem disabled>{t({ en: "Loading…", km: "កំពុងផ្ទុក…" })}</DropdownMenuItem>
          )}
          {collections.data?.map((c) => (
            <DropdownMenuItem key={c.id} disabled={added.includes(c.id)} onSelect={() => void add(c)}>
              {added.includes(c.id) && <Check />} <span className="truncate">{c.name}</span>
            </DropdownMenuItem>
          ))}
          {collections.data?.length === 0 && (
            <DropdownMenuItem disabled>{t({ en: "No collections yet", km: "មិនទាន់មានបណ្តុំ" })}</DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setNewOpen(true)}>
            <Plus /> {t({ en: "New collection", km: "បណ្តុំថ្មី" })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NewCollectionDialog open={newOpen} onOpenChange={setNewOpen} onCreated={(c) => void add(c)} />
    </>
  )
}
