"use client"

/**
 * /post/[id]: the post (keys.post — usually already in the cache from the feed hover, so the media
 * morphs from the feed) and its comments side by side on wide screens.
 */
import { AuthorRowSkeleton, PostDetailBodySkeleton } from "./page-skeletons"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { FileQuestion } from "lucide-react"
import { useSWRConfig } from "swr"

import { FollowButton } from "@/components/profile/follow-button"
import { EmptyState } from "@/components/shared/bits"
import { InlineError } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { api, hasCode } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import type { PostResponse } from "@/types/api"

import { CommentsPanel } from "./comments"
import { usePostCache } from "./feed-cache"
import { PostCard } from "./post-card"

export function PostDetail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const me = useMaybeMe()
  // A cached copy (feed card / prefetch) paints at once and the media morph runs on it; the background refresh
  // waits until the morph is done so a re-render can't land mid-transition (live stats arrive via realtime anyway)
  const {
    data: post,
    error,
    mutate: refresh,
  } = useApi(keys.post(id), () => api.posts.get(id), {
    revalidateIfStale: false,
  })
  useEffect(() => {
    const later = setTimeout(() => void refresh(), 450)
    return () => clearTimeout(later)
  }, [id, refresh])
  const author = post?.author.username
  const profile = useApi(post && me && !post.isMine ? keys.profile(author!) : null, () => api.users.profile(author!))

  // Live: the post was deleted or hidden from us while it was open
  const [removed, setRemoved] = useState(false)
  const postCache = usePostCache()
  useRealtime("feed", (e) => {
    if (e.type !== "post_removed" || e.postId !== id) return
    setRemoved(true)
    postCache.remove(id)
  })

  if (removed || (error && !post)) {
    if (removed || hasCode(error, "NOT_FOUND", "FORBIDDEN")) {
      return (
        <div className="animate-fade-in rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<FileQuestion />}
            title={t({ en: "This post isn’t available", km: "ការបង្ហោះនេះមិនមានទេ" })}
            description={t({
              en: "It may have been deleted, or its author limited who can see it.",
              km: "វាប្រហែលជាត្រូវបានលុប ឬអ្នកបង្ហោះបានកំណត់អ្នកដែលអាចមើលឃើញ។",
            })}
            action={
              <Button asChild className="press">
                <Link href="/home">{t({ en: "Back to home", km: "ត្រឡប់ទៅទំព័រដើម" })}</Link>
              </Button>
            }
          />
        </div>
      )
    }
    return <InlineError error={error} onRetry={() => void refresh()} />
  }

  if (!post) return <PostDetailBodySkeleton />

  const setPost = (p: PostResponse) => void mutate(keys.post(id), p, { revalidate: false })

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <PostCard post={post} priority variant="detail" onChange={setPost} onRemoved={() => router.replace("/home")} />
      <section
        id="comments"
        aria-labelledby="comments-h"
        className="scroll-mt-20 rounded-[24px] border border-line bg-surface p-5 lg:sticky lg:top-6"
      >
        {/* Reserve the author row while it loads, so the comments don't jump */}
        {!profile.data && profile.isLoading && <AuthorRowSkeleton />}
        {profile.data && !profile.data.isMe && (
          <div className="mb-4 flex animate-fade-in items-center gap-3 border-b border-line pb-4">
            <UserAvatar src={profile.data.avatarUrl} name={profile.data.displayName} alt="" size={40} />
            <div className="min-w-0 flex-1">
              <Link href={`/u/${profile.data.username}`} className="block truncate text-title-s hover:underline">
                {profile.data.displayName}
              </Link>
              <p lang={locale} className="truncate text-caption text-faint">
                {t({
                  en: `${fullNumber(profile.data.followerCount)} ${profile.data.followerCount === 1 ? "follower" : "followers"}`,
                  km: `អ្នកតាមដាន ${fullNumber(profile.data.followerCount)}`,
                })}
              </p>
            </div>
            <FollowButton
              userId={profile.data.id}
              name={profile.data.displayName}
              status={profile.data.followStatus}
              followsMe={profile.data.followsMe}
              size="sm"
              onChange={(s) => profile.mutate({ ...profile.data!, followStatus: s }, { revalidate: false })}
            />
          </div>
        )}
        <h2 id="comments-h" lang={locale} className="mb-4 text-title-l">
          {t({ en: "Comments", km: "មតិ" })} · {fullNumber(post.commentCount)}
        </h2>
        <CommentsPanel
          kind="post"
          targetId={post.id}
          commentsEnabled={post.commentsEnabled}
          ownsContent={post.isMine}
          onCountChange={(delta) =>
            mutate(
              keys.post(id),
              (p?: PostResponse) => (p ? { ...p, commentCount: Math.max(0, p.commentCount + delta) } : p),
              { revalidate: false },
            )
          }
        />
      </section>
    </div>
  )
}
