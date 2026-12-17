"use client"

/**
 * Post card for every post type (Figma: Post card — Text, Photo, Carousel, Video, Poll, Audio).
 *
 * Data: reactions (PUT/DELETE /posts/{id}/like), save, hide/unhide, share count, likers, poll votes,
 * owner edit / pin / delete — all optimistic and reconciled with the server's answer. Every change
 * goes to `onChange` (so the owning list updates in place) and into the shared `keys.post(id)` cache
 * (so the post page and any other copy stay in sync). Hovering a link to the post seeds that cache,
 * so /post/[id] renders instantly and the media morphs with a shared <ViewTransition>.
 */
import { memo, useEffect, useRef, useState, ViewTransition } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import {
  Bookmark,
  Ellipsis,
  Eye,
  EyeOff,
  Flag,
  FolderPlus,
  Heart,
  Link as LinkIcon,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Pin,
  PinOff,
  Send,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useAuthGate, useIsGuest } from "@/components/guest/auth-gate"
import { SaveToCollectionDialog } from "@/components/profile/collection-picker"
import { ReportDialog } from "@/components/report/report-flow"
import { RelativeTime } from "@/components/shared/relative-time"
import { RichText } from "@/components/shared/rich-text"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api, errorMessage } from "@/lib/api"
import { prefetch } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { useRealtime, useWatch } from "@/lib/realtime/realtime"
import { compactNumber, fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { DEFAULT_REACTION, REACTIONS } from "@/lib/reactions"
import type { PostResponse, ReactionEmoji } from "@/types/api"

import { EditPostDialog } from "./edit-post-dialog"
import { LikersDialog } from "./likers-dialog"
import { PollView } from "./poll"
import { AudioPlayer, Carousel, PostVideo, SinglePhoto, SoundChip, TextPostCard } from "./post-media"
import {
  applyLivePoll,
  applyLiveStats,
  applyReaction,
  failSlowly,
  postPath,
  reconcileLike,
  VISIBILITY_LABEL,
} from "./post-utils"
import { usePostView } from "./post-views"
import { ReactionPicker } from "./reaction-picker"
import { ShareDialog } from "./share-dialog"
import { VISIBILITY_ICON } from "./visibility-picker"

const COLLAPSE_MS = 240
const LONG_CAPTION = 280

export const PostCard = memo(function PostCard({
  post,
  priority,
  onChange,
  onRemoved,
  variant = "feed",
  interactive = true,
  className,
}: {
  post: PostResponse
  priority?: boolean
  onChange?: (p: PostResponse) => void
  /** Called after the post was deleted (after the collapse animation) */
  onRemoved?: () => void
  /** "detail" shows the full caption and links nowhere for the post itself */
  variant?: "feed" | "detail"
  /** false = static showcase (landing): no API calls, no cache writes, nothing clickable */
  interactive?: boolean
  className?: string
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const me = useMaybeMe()
  const guest = useIsGuest() || !me
  const gate = useAuthGate()

  // Local copy so the card works with or without an owner; the owner's newer data always wins.
  const [p, setP] = useState(post)
  const [prev, setPrev] = useState(post)
  if (post !== prev) {
    setPrev(post)
    setP(post)
  }
  // Freshest copy for async handlers (update() writes it synchronously; the effect catches prop changes)
  const latest = useRef(p)
  useEffect(() => {
    latest.current = p
  }, [p])

  const [hidden, setHidden] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [burst, setBurst] = useState(0)
  const [likersOpen, setLikersOpen] = useState(false)
  const [expanded, setExpanded] = useState(variant === "detail")
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPress = useRef(false)
  const refetched = useRef(false)
  const { ref: viewRef, visible } = usePostView<HTMLElement>(p.id, {
    observe: interactive,
    track: !guest && !p.isMine,
  })
  // Live stats / comments / poll results for posts on screen (and the open post page)
  useWatch("post", p.id, interactive && !guest && (variant === "detail" || visible))
  const reacting = useRef(0)
  useRealtime("posts", (e) => {
    if (!interactive) return
    const cur = latest.current
    if (e.type === "stats" && e.targetType === "post" && e.id === cur.id) {
      const next = applyLiveStats(cur, e, reacting.current > 0)
      if (next !== cur) update(next)
    } else if (e.type === "poll" && e.postId === cur.id && cur.poll) {
      update({ ...cur, poll: applyLivePoll(cur.poll, e) })
    } else if (e.type === "new_comment" && e.targetType === "post" && e.id === cur.id && variant === "feed") {
      // On the post page the comments panel counts it; absolute stats correct any drift
      update({ ...cur, commentCount: cur.commentCount + 1 })
    }
  })

  const href = postPath(p.id)
  const firstName = p.author.displayName.split(" ")[0]
  const visibility = VISIBILITY_LABEL[p.visibility] ? p.visibility : "public"
  const VisIcon = VISIBILITY_ICON[visibility]
  const media = p.media ?? []
  const topReactions = p.topReactions ?? []
  const anyCounts = p.likeCount > 0 || p.commentCount > 0 || p.shareCount > 0 || (p.isMine && !!p.reachCount)
  const showCounts = !p.hideLikeCount || p.isMine

  function update(next: PostResponse) {
    latest.current = next
    setP(next)
    onChange?.(next)
    if (interactive) void mutate(keys.post(next.id), next, { revalidate: false })
  }

  /** Presigned media URL expired: fetch the post again (once) for fresh URLs. */
  function refreshMedia() {
    if (refetched.current || !interactive) return
    refetched.current = true
    api.posts
      .get(p.id)
      .then(update)
      .catch(() => {})
  }

  /** Seed the post page's cache with what we already have, so it renders in the same commit. */
  function warm() {
    if (!interactive) return
    void mutate(keys.post(p.id), latest.current, { revalidate: false })
  }

  async function react(next: ReactionEmoji | null) {
    setPickerOpen(false)
    if (gate({ action: "react", name: firstName })) return
    const before = latest.current
    if (next) setBurst((b) => b + 1)
    reacting.current += 1
    await optimistic({
      apply: () => update(applyReaction(before, next)),
      rollback: () => update(before),
      request: () => failSlowly(() => (next ? api.posts.like(p.id, next) : api.posts.unlike(p.id))),
      onSuccess: (res) => update(reconcileLike(latest.current, res)),
      failMessage: t({ en: "Couldn’t save your reaction", km: "មិនអាចរក្សាទុកប្រតិកម្មរបស់អ្នកបានទេ" }),
      locale,
    })
    reacting.current -= 1
  }

  async function toggleSave() {
    if (gate({ action: "save" })) return
    const before = latest.current
    const next = !before.savedByMe
    await optimistic({
      apply: () => update({ ...before, savedByMe: next }),
      rollback: () => update(before),
      request: () => failSlowly(() => (next ? api.posts.save(p.id) : api.posts.unsave(p.id))),
      onSuccess: (res) => {
        update({ ...latest.current, savedByMe: res.saved })
        toast.success(
          res.saved ? t({ en: "Saved", km: "បានរក្សាទុក" }) : t({ en: "Removed from saved", km: "បានដកចេញពីការរក្សាទុក" }),
        )
      },
      failMessage: t({ en: "Couldn’t update saved", km: "មិនអាចកែការរក្សាទុកបានទេ" }),
      locale,
    })
  }

  async function hide() {
    if (gate({ action: "more" })) return
    await optimistic({
      apply: () => setHidden(true),
      rollback: () => setHidden(false),
      request: () => failSlowly(() => api.posts.hide(p.id)),
      failMessage: t({ en: "Couldn’t hide this post", km: "មិនអាចលាក់ការបង្ហោះនេះបានទេ" }),
      locale,
    })
  }

  async function unhide() {
    await optimistic({
      apply: () => setHidden(false),
      rollback: () => setHidden(true),
      request: () => api.posts.unhide(p.id),
      failMessage: t({ en: "Couldn’t undo", km: "មិនអាចមិនធ្វើវិញបានទេ" }),
      locale,
    })
  }

  async function recordShare() {
    if (guest) return
    try {
      const res = await api.posts.share(p.id)
      update({ ...latest.current, shareCount: res.shareCount })
    } catch {
      // A share count that didn't record is not worth bothering the person about
    }
  }

  async function togglePin() {
    const before = latest.current
    await optimistic({
      apply: () => update({ ...before, isPinned: !before.isPinned }),
      rollback: () => update(before),
      request: () => failSlowly(() => api.posts.update(p.id, { pinned: !before.isPinned })),
      onSuccess: (res) => {
        update(res)
        toast.success(
          res.isPinned
            ? t({ en: "Pinned to your profile", km: "បានខ្ទាស់លើប្រវត្តិរូប" })
            : t({ en: "Unpinned", km: "បានដកការខ្ទាស់" }),
        )
      },
      failMessage: t({ en: "Couldn’t change the pin", km: "មិនអាចប្តូរការខ្ទាស់បានទេ" }),
      locale,
    })
  }

  function removed() {
    setRemoving(true)
    void mutate(keys.post(p.id), undefined, { revalidate: false })
    setTimeout(() => onRemoved?.(), COLLAPSE_MS)
  }

  // ── Picker hover / long-press ────────────────────────────────────
  function openPickerSoon() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setPickerOpen(true), 450)
  }
  function closePickerSoon() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setPickerOpen(false), 300)
  }

  const reaction = p.myReaction ?? (p.likedByMe ? DEFAULT_REACTION : null)
  const reactionName = REACTIONS.find((r) => r.emoji === reaction)
  const longCaption = (p.caption?.length ?? 0) > LONG_CAPTION
  const placeName = p.place ? (locale === "km" && p.place.nameKm) || p.place.nameEn : null

  return (
    <div className={cn("collapsible", className)} data-collapsed={removing}>
      <div className="min-h-0 overflow-hidden">
        {hidden ? (
          <div className="flex animate-fade-in items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
            <EyeOff className="size-5 shrink-0 text-muted-foreground" />
            <div lang={locale} className="min-w-0 flex-1">
              <p className="text-title-s">{t({ en: "Post hidden", km: "បានលាក់ការបង្ហោះ" })}</p>
              <p className="text-body-s text-muted-foreground">
                {t({
                  en: `You won’t see this post from ${p.author.displayName} again.`,
                  km: `អ្នកនឹងមិនឃើញការបង្ហោះនេះពី ${p.author.displayName} ទៀតទេ។`,
                })}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={unhide} className="press text-brand-text">
              {t({ en: "Undo", km: "មិនធ្វើវិញ" })}
            </Button>
          </div>
        ) : (
          <article
            ref={viewRef}
            aria-labelledby={`post-${p.id}-author`}
            inert={!interactive}
            className={cn(
              "relative flex animate-fade-in flex-col gap-3 rounded-[24px] border border-line bg-surface pt-4 pb-2",
              !interactive && "pointer-events-none select-none",
            )}
          >
            {/* Header */}
            <header className="flex items-center gap-3 pr-3 pl-4">
              <Link
                href={`/u/${p.author.username}`}
                onMouseEnter={() =>
                  prefetch(keys.profile(p.author.username), () => api.users.profile(p.author.username))
                }
                className="rounded-full outline-none focus-visible:shadow-focus"
                tabIndex={-1}
                aria-hidden="true"
              >
                <UserAvatar src={p.author.avatarUrl} alt="" size={40} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Link
                    id={`post-${p.id}-author`}
                    href={`/u/${p.author.username}`}
                    onMouseEnter={() =>
                      prefetch(keys.profile(p.author.username), () => api.users.profile(p.author.username))
                    }
                    className="truncate text-title-s text-foreground outline-none hover:underline focus-visible:shadow-focus"
                  >
                    {p.author.displayName}
                  </Link>
                  {p.isPinned && (
                    <span lang={locale} className="inline-flex shrink-0 items-center gap-1 text-label-s text-faint">
                      <Pin className="size-3" aria-hidden="true" /> {t({ en: "Pinned", km: "បានខ្ទាស់" })}
                    </span>
                  )}
                </div>
                <p className="flex items-center gap-1 truncate text-caption text-faint">
                  <span className="truncate">@{p.author.username}</span>
                  <span aria-hidden="true">·</span>
                  {variant === "detail" ? (
                    <RelativeTime iso={p.createdAt} />
                  ) : (
                    <Link href={href} onMouseEnter={warm} onFocus={warm} className="shrink-0 hover:underline">
                      <RelativeTime iso={p.createdAt} />
                    </Link>
                  )}
                  {p.place && (
                    <>
                      <span aria-hidden="true">·</span>
                      <MapPin className="size-[13px] shrink-0" aria-hidden="true" />
                      <Link
                        href={`/place/${p.place.id}?name=${encodeURIComponent(p.place.nameEn)}`}
                        lang={locale === "km" && p.place.nameKm ? "km" : undefined}
                        className="truncate text-muted-foreground hover:underline"
                      >
                        {placeName}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <span
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-subtle sm:w-auto sm:gap-1 sm:px-2"
                title={t(VISIBILITY_LABEL[visibility])}
              >
                <VisIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <span lang={locale} className="sr-only text-label-s text-muted-foreground sm:not-sr-only">
                  {t(VISIBILITY_LABEL[visibility])}
                </span>
              </span>
              {interactive && (
                <PostMenu
                  post={p}
                  guest={guest}
                  onSave={toggleSave}
                  onHide={hide}
                  onPin={togglePin}
                  onEdited={update}
                  onDeleted={removed}
                />
              )}
            </header>

            {/* Caption (text posts put the text on the background instead) */}
            {p.type !== "text" && p.caption && (
              <div className="px-4">
                <RichText
                  text={p.caption}
                  className={cn("text-body-l text-foreground", !expanded && longCaption && "line-clamp-4")}
                />
                {!expanded && longCaption && (
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className="mt-0.5 text-label-m text-muted-foreground hover:underline"
                  >
                    {t({ en: "See more", km: "មើលបន្ថែម" })}
                  </button>
                )}
              </div>
            )}

            {/* Media */}
            <div className={cn(p.type === "poll" ? "" : "px-3")}>
              <ViewTransition name={`post-media-${p.id}`} share={{ tab: "none", default: "morph" }} default="none">
                <div>
                  {p.type === "text" && (
                    <TextPostCard text={p.caption ?? ""} background={p.textBackground} textStyle={p.textStyle} />
                  )}
                  {p.type === "photo" && media[0] && (
                    <SinglePhoto item={media[0]} priority={priority} onExpired={refreshMedia} />
                  )}
                  {p.type === "carousel" && media.length > 0 && (
                    <Carousel items={media} onExpired={refreshMedia} priority={priority} />
                  )}
                  {p.type === "video" && media[0] && <PostVideo item={media[0]} onExpired={refreshMedia} />}
                  {p.type === "poll" && p.poll && (
                    <PollView post={p} onChange={(poll) => update({ ...latest.current, poll })} />
                  )}
                  {p.type === "audio" && (
                    <AudioPlayer
                      src={media[0]?.url ?? p.sound?.audioUrl ?? null}
                      title={p.sound?.title ?? t({ en: "Audio", km: "សំឡេង" })}
                      subtitle={p.sound?.artistName ?? null}
                      seed={p.id}
                      durationMs={media[0]?.durationMs ?? p.sound?.durationMs}
                      onExpired={refreshMedia}
                    />
                  )}
                </div>
              </ViewTransition>
              {p.sound && p.type !== "audio" && <SoundChip sound={p.sound} className="mt-2.5 ml-1" />}
            </div>

            {/* Reaction summary (only when there is something to count) */}
            {anyCounts && (
              <div className="flex items-center gap-2 px-4">
                <button
                  type="button"
                  disabled={!showCounts || p.likeCount === 0}
                  onClick={() => (gate({ action: "more" }) ? null : setLikersOpen(true))}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-full text-left outline-none focus-visible:shadow-focus enabled:hover:underline disabled:cursor-default"
                >
                  {topReactions.length > 0 && (
                    <span className="flex shrink-0 items-center" aria-hidden="true">
                      {topReactions.map((r, i) => (
                        <span
                          key={r}
                          className={cn(
                            "flex size-6 animate-pop items-center justify-center rounded-full border-2 border-surface bg-subtle text-caption",
                            i < topReactions.length - 1 && "-mr-1.5",
                          )}
                        >
                          {r}
                        </span>
                      ))}
                    </span>
                  )}
                  <span lang={locale} className="min-w-0 truncate text-caption text-muted-foreground">
                    {!showCounts
                      ? ""
                      : p.likedByMe && p.likeCount > 1
                        ? t({
                            en: `You and ${fullNumber(p.likeCount - 1)} ${p.likeCount === 2 ? "other" : "others"}`,
                            km: `អ្នក និង ${fullNumber(p.likeCount - 1)} នាក់ផ្សេងទៀត`,
                          })
                        : t({
                            en: `${fullNumber(p.likeCount)} ${p.likeCount === 1 ? "reaction" : "reactions"}`,
                            km: `${fullNumber(p.likeCount)} ប្រតិកម្ម`,
                          })}
                  </span>
                </button>
                <span lang={locale} className="shrink-0 text-caption text-faint">
                  {p.isMine && !!p.reachCount && (
                    <span className="mr-1.5 inline-flex items-center gap-1">
                      <Eye className="size-3.5" aria-hidden="true" />
                      {t({
                        en: `${compactNumber(p.reachCount)} reached`,
                        km: `ឈានដល់ ${compactNumber(p.reachCount)}`,
                      })}{" "}
                      ·
                    </span>
                  )}
                  {t({
                    en: [
                      p.commentCount > 0 &&
                        `${fullNumber(p.commentCount)} ${p.commentCount === 1 ? "comment" : "comments"}`,
                      p.shareCount > 0 && `${fullNumber(p.shareCount)} ${p.shareCount === 1 ? "share" : "shares"}`,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    km: [
                      p.commentCount > 0 && `${fullNumber(p.commentCount)} មតិ`,
                      p.shareCount > 0 && `${fullNumber(p.shareCount)} ការចែករំលែក`,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  })}
                </span>
              </div>
            )}

            <div className="px-4">
              <div className="h-px bg-line" />
            </div>

            {/* Actions */}
            <div className="relative flex items-center gap-0.5 px-2">
              <div
                className="relative"
                onMouseEnter={openPickerSoon}
                onMouseLeave={closePickerSoon}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPickerOpen(false)}
              >
                {pickerOpen && (
                  <ReactionPicker
                    value={reaction}
                    onPick={(emoji) => react(emoji === reaction ? null : emoji)}
                    className="absolute bottom-[calc(100%+8px)] left-0 z-20"
                  />
                )}
                <button
                  type="button"
                  aria-pressed={!!reaction}
                  aria-haspopup="menu"
                  aria-label={
                    reaction
                      ? t({
                          en: `Reacted ${reactionName?.label ?? ""}. ${p.likeCount} ${p.likeCount === 1 ? "reaction" : "reactions"}. Press up arrow for more.`,
                          km: `បានប្រតិកម្ម ${reactionName?.labelKm ?? ""}។ ${p.likeCount} ប្រតិកម្ម`,
                        })
                      : t({
                          en: `React. ${p.likeCount} ${p.likeCount === 1 ? "reaction" : "reactions"}. Press up arrow for more.`,
                          km: `ប្រតិកម្ម។ ${p.likeCount} ប្រតិកម្ម`,
                        })
                  }
                  onClick={() => {
                    if (longPress.current) {
                      longPress.current = false
                      return
                    }
                    void react(reaction ? null : DEFAULT_REACTION)
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType !== "touch") return
                    hoverTimer.current = setTimeout(() => {
                      longPress.current = true
                      setPickerOpen(true)
                    }, 400)
                  }}
                  onPointerUp={() => hoverTimer.current && clearTimeout(hoverTimer.current)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault()
                      setPickerOpen(true)
                    }
                    if (e.key === "Escape") setPickerOpen(false)
                  }}
                  className={cn(
                    "relative flex h-10 press items-center gap-1.5 rounded-full px-3 text-label-m transition-colors duration-micro outline-none select-none focus-visible:shadow-focus",
                    reaction ? "bg-brand-soft text-on-soft" : "text-muted-foreground hover:bg-subtle",
                  )}
                >
                  {burst > 0 && reaction && (
                    <span
                      key={burst}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-5 size-8 -translate-x-1/2 -translate-y-1/2 animate-burst rounded-full bg-primary/35"
                    />
                  )}
                  {reaction ? (
                    <span key={reaction} className="animate-pop text-body-l leading-none" aria-hidden="true">
                      {reaction}
                    </span>
                  ) : (
                    <Heart className="size-[22px]" strokeWidth={1.8} />
                  )}
                  {showCounts && p.likeCount > 0 && <span className="tabular-nums">{compactNumber(p.likeCount)}</span>}
                </button>
              </div>
              {variant === "detail" ? (
                <a
                  href="#comments"
                  aria-label={t({
                    en: `${p.commentCount} ${p.commentCount === 1 ? "comment" : "comments"}`,
                    km: `${p.commentCount} មតិ`,
                  })}
                  className="flex h-10 press items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <MessageCircle className="size-[22px]" strokeWidth={1.8} />
                  {p.commentCount > 0 && <span className="tabular-nums">{compactNumber(p.commentCount)}</span>}
                </a>
              ) : (
                <Link
                  href={`${href}#comments`}
                  onMouseEnter={warm}
                  onFocus={warm}
                  onTouchStart={warm}
                  aria-label={t({
                    en: `${p.commentCount} ${p.commentCount === 1 ? "comment" : "comments"}`,
                    km: `${p.commentCount} មតិ`,
                  })}
                  className="flex h-10 press items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <MessageCircle className="size-[22px]" strokeWidth={1.8} />
                  {p.commentCount > 0 && <span className="tabular-nums">{compactNumber(p.commentCount)}</span>}
                </Link>
              )}
              <ShareDialog url={href} title={p.author.displayName} onShared={recordShare} disabled={!interactive}>
                <button
                  type="button"
                  aria-label={t({
                    en: `Share. ${p.shareCount} ${p.shareCount === 1 ? "share" : "shares"}`,
                    km: `ចែករំលែក។ ${p.shareCount}`,
                  })}
                  className="flex h-10 press items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <Send className="size-[22px]" strokeWidth={1.8} />
                  {p.shareCount > 0 && <span className="tabular-nums">{compactNumber(p.shareCount)}</span>}
                </button>
              </ShareDialog>
              <div className="flex-1" />
              {variant === "feed" && (
                <Link
                  href={href}
                  onMouseEnter={warm}
                  onFocus={warm}
                  onTouchStart={warm}
                  className="sr-only focus:not-sr-only focus:rounded-full focus:px-3 focus:py-2 focus:text-label-m"
                >
                  {t({ en: "Open post", km: "បើកការបង្ហោះ" })}
                </Link>
              )}
              <button
                type="button"
                aria-pressed={p.savedByMe}
                aria-label={
                  p.savedByMe
                    ? t({ en: "Remove from saved", km: "ដកចេញពីការរក្សាទុក" })
                    : t({ en: "Save post", km: "រក្សាទុកការបង្ហោះ" })
                }
                onClick={toggleSave}
                className="flex size-9 press items-center justify-center rounded-full transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
              >
                <Bookmark
                  key={String(p.savedByMe)}
                  className={cn(
                    "size-5 transition-colors duration-micro",
                    p.savedByMe ? "animate-pop fill-primary text-primary" : "text-foreground",
                  )}
                  strokeWidth={1.8}
                />
              </button>
            </div>
            {likersOpen && (
              <LikersDialog postId={p.id} count={p.likeCount} open={likersOpen} onOpenChange={setLikersOpen} />
            )}
          </article>
        )}
      </div>
    </div>
  )
})

function PostMenu({
  post,
  guest,
  onSave,
  onHide,
  onPin,
  onEdited,
  onDeleted,
}: {
  post: PostResponse
  guest: boolean
  onSave: () => void
  onHide: () => void
  onPin: () => void
  onEdited: (p: PostResponse) => void
  onDeleted: () => void
}) {
  const { t, locale } = useLocale()
  const gate = useAuthGate()
  const [reportOpen, setReportOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}${postPath(post.id)}`)
      toast.success(t({ en: "Link copied", km: "បានចម្លងតំណ" }))
    } catch {
      toast.error(t({ en: "Couldn’t copy the link", km: "មិនអាចចម្លងតំណបានទេ" }))
    }
  }

  async function remove() {
    setDeleting(true)
    try {
      await api.posts.remove(post.id)
      setDeleteOpen(false)
      toast.success(t({ en: "Post deleted", km: "បានលុបការបង្ហោះ" }))
      onDeleted()
    } catch (e) {
      toast.error(t({ en: "Couldn’t delete the post", km: "មិនអាចលុបការបង្ហោះបានទេ" }), {
        description: errorMessage(e, locale),
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t({ en: "Post options", km: "ជម្រើសការបង្ហោះ" })}
            className="flex size-9 shrink-0 press items-center justify-center rounded-full text-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
          >
            <Ellipsis className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" lang={locale}>
          {post.isMine && (
            <>
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <Pencil /> {t({ en: "Edit post", km: "កែការបង្ហោះ" })}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onPin}>
                {post.isPinned ? <PinOff /> : <Pin />}
                {post.isPinned
                  ? t({ en: "Unpin from profile", km: "ដកការខ្ទាស់ពីប្រវត្តិរូប" })
                  : t({ en: "Pin to profile", km: "ខ្ទាស់លើប្រវត្តិរូប" })}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={onSave}>
            <Bookmark /> {post.savedByMe ? t({ en: "Unsave", km: "ឈប់រក្សាទុក" }) : t({ en: "Save", km: "រក្សាទុក" })}
          </DropdownMenuItem>
          {!guest && (
            <DropdownMenuItem onSelect={() => setCollectionOpen(true)}>
              <FolderPlus /> {t({ en: "Save to collection", km: "រក្សាទុកក្នុងបណ្តុំ" })}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={copyLink}>
            <LinkIcon /> {t({ en: "Copy link", km: "ចម្លងតំណ" })}
          </DropdownMenuItem>
          {!post.isMine && !guest && (
            <DropdownMenuItem onSelect={onHide}>
              <EyeOff /> {t({ en: "Hide post", km: "លាក់ការបង្ហោះ" })}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {post.isMine ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
              <Trash2 /> {t({ en: "Delete post", km: "លុបការបង្ហោះ" })}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem variant="destructive" onSelect={() => gate({ action: "more" }) || setReportOpen(true)}>
              <Flag /> {t({ en: "Report post", km: "រាយការណ៍ការបង្ហោះ" })}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {!guest && collectionOpen && (
        <SaveToCollectionDialog target={{ postId: post.id }} open={collectionOpen} onOpenChange={setCollectionOpen} />
      )}
      {!post.isMine && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          target={{ type: "post", id: post.id, label: post.author.displayName }}
        />
      )}
      {post.isMine && <EditPostDialog post={post} open={editOpen} onOpenChange={setEditOpen} onSaved={onEdited} />}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent size="sm">
          <DialogTitle lang={locale}>{t({ en: "Delete this post?", km: "លុបការបង្ហោះនេះ?" })}</DialogTitle>
          <DialogDescription lang={locale}>
            {t({
              en: "It will be removed from your profile and everyone’s feed. This can’t be undone.",
              km: "វានឹងត្រូវដកចេញពីប្រវត្តិរូប និងព័ត៌មានរបស់អ្នកទាំងអស់គ្នា។ មិនអាចត្រឡប់វិញបានទេ។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button variant="destructive" onClick={remove} disabled={deleting} className="press">
              {deleting && <Loader2 className="animate-spin" />}
              {t({ en: "Delete", km: "លុប" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
