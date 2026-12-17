"use client"

/**
 * /tag/[tag]: GET /hashtags/{tag}/posts and /hashtags/{tag}/reels (cursor grids), the post count
 * from GET /hashtags?q= (exact match). Both lists are public, so guests see them too.
 */
import { useState } from "react"
import { useParams } from "next/navigation"
import { Check, Hash, Plus, Send } from "lucide-react"

import { ShareDialog } from "@/components/feed/share-dialog"
import { useAuthGate } from "@/components/guest/auth-gate"
import { InlineError, ListFooter, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { fullNumber } from "@/lib/format"
import { optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import type { PostResponse, ReelResponse } from "@/types/api"

import { GridEmpty, GridSkeleton, PostGrid, ReelGrid, TabsRow } from "./collection-header"

type Tab = "posts" | "clips"

export function TagView() {
  const params = useParams<{ tag: string }>()
  const tag = decodeURIComponent(params.tag).replace(/^#/, "")
  const { t, locale } = useLocale()
  const [tab, setTab] = useState<Tab>("posts")
  const info = useApi(["hashtag", tag.toLowerCase()], () => api.hashtags.search(tag))
  const count = info.data?.find((h) => h.tag.toLowerCase() === tag.toLowerCase())?.postCount
  const km = /[ក-៿]/.test(tag)

  return (
    <>
      <section className="flex animate-enter flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="flex size-[100px] shrink-0 items-center justify-center rounded-[24px] bg-sunrise text-white sm:size-[120px]">
          <Hash className="size-12" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-h1" lang={km ? "km" : undefined}>
            #{tag}
          </h1>
          <div lang={locale} className="mt-1 text-body-s text-muted-foreground">
            {info.isLoading ? (
              <span className="inline-block h-3.5 w-24 animate-pulse rounded-full bg-subtle align-middle" />
            ) : count !== undefined ? (
              t({ en: `${fullNumber(count)} ${count === 1 ? "post" : "posts"}`, km: `${fullNumber(count)} ការបង្ហោះ` })
            ) : (
              t({ en: "Hashtag", km: "ហាសថេក" })
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <FollowHashtag tag={tag} />
            <ShareDialog url={`/tag/${encodeURIComponent(tag)}`} title={`#${tag}`}>
              <Button variant="secondary" className="press bg-subtle text-foreground">
                <Send /> {t({ en: "Share", km: "ចែករំលែក" })}
              </Button>
            </ShareDialog>
          </div>
        </div>
      </section>
      <TabsRow<Tab>
        label={t({ en: "Hashtag content", km: "មាតិកាហាសថេក" })}
        tabs={[
          { id: "posts", label: { en: "Posts", km: "ការបង្ហោះ" } },
          { id: "clips", label: { en: "Clips", km: "ក្លីប" } },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "posts" ? <TagPosts tag={tag} /> : <TagClips tag={tag} />}
    </>
  )
}

function TagPosts({ tag }: { tag: string }) {
  const list = useCursorList<PostResponse>(["hashtag-posts", tag.toLowerCase()], (cursor) =>
    api.hashtags.posts(tag, { cursor, limit: 18 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return <GridEmpty text={{ en: "No posts with this hashtag yet.", km: "មិនទាន់មានការបង្ហោះជាមួយហាសថេកនេះទេ។" }} />
  return (
    <>
      <PostGrid posts={list.items} firstLoad={firstLoad} />
      <ListFooter list={list} skeleton={<GridSkeleton count={3} />} />
    </>
  )
}

function TagClips({ tag }: { tag: string }) {
  const list = useCursorList<ReelResponse>(["hashtag-reels", tag.toLowerCase()], (cursor) =>
    api.hashtags.reels(tag, { cursor, limit: 16 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton count={8} tall />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return <GridEmpty text={{ en: "No clips with this hashtag yet.", km: "មិនទាន់មានក្លីបជាមួយហាសថេកនេះទេ។" }} />
  return (
    <>
      <ReelGrid reels={list.items} firstLoad={firstLoad} />
      <ListFooter list={list} skeleton={<GridSkeleton count={4} tall />} />
    </>
  )
}

/** Follow / Following for a hashtag (PUT/DELETE /hashtags/{tag}/follow); the state comes from GET /me/hashtags. */
function FollowHashtag({ tag }: { tag: string }) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const gate = useAuthGate()
  const followed = useApi(me ? ["me-hashtags"] : null, () => api.me.hashtags())
  const [local, setLocal] = useState<boolean | null>(null)
  const following = local ?? !!followed.data?.some((h) => h.tag.toLowerCase() === tag.toLowerCase())

  async function toggle() {
    if (gate({ action: "follow" })) return
    const next = !following
    await optimistic({
      apply: () => setLocal(next),
      rollback: () => setLocal(!next),
      request: () => (next ? api.hashtags.follow(tag) : api.hashtags.unfollow(tag)),
      onSuccess: (res) => {
        setLocal(res.following)
        void followed.mutate()
      },
      failMessage: t({ en: "Couldn’t update the hashtag", km: "មិនអាចកែហាសថេកបានទេ" }),
      locale,
    })
  }

  return (
    <Button
      onClick={toggle}
      variant={following ? "secondary" : "default"}
      aria-pressed={following}
      disabled={!!me && followed.isLoading}
      className="press"
    >
      {following ? <Check key="on" className="animate-pop" /> : <Plus key="off" />}
      <span lang={locale}>
        {following ? t({ en: "Following", km: "កំពុងតាមដាន" }) : t({ en: "Follow", km: "តាមដាន" })}
      </span>
    </Button>
  )
}
