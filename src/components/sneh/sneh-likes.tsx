"use client"

/**
 * Likes you: GET /dating/likes/received and GET /dating/intros/received (cursor paged).
 * Like back → POST /dating/likes (it’s a match, since they liked you first); pass → POST /dating/passes.
 * Both remove the person from the grid at once (collapse) and roll back on failure.
 */
import { useState } from "react"
import { useSWRConfig } from "swr"
import { Heart, HeartHandshake, Sparkles, X } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { RemoteImage } from "@/components/shared/remote-image"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { SnehLikesGridSkeleton } from "@/components/events/page-skeletons"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { api } from "@/lib/api"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useCursorList } from "@/lib/api/hooks"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingCardResponse, ReceivedLikeResponse } from "@/types/api"

import { nameAge, snehKeys } from "./sneh-data"
import { MatchDialog } from "./sneh-dialogs"
import { NoPhoto, SnehCard } from "./sneh-card"

type Tab = "likes" | "intros"

export function SnehLikes() {
  const { t, locale } = useLocale()
  const [tab, setTab] = useState<Tab>("likes")
  return (
    <>
      <p lang={locale} className="mt-5 text-body-m text-muted-foreground">
        {t({
          en: "These people already liked you. Like them back to match instantly.",
          km: "មនុស្សទាំងនេះបានចូលចិត្តអ្នករួចហើយ។ ចូលចិត្តពួកគេវិញដើម្បីត្រូវគ្នាភ្លាមៗ។",
        })}
      </p>
      <SegmentedTabs
        className="mt-4 max-w-[320px]"
        stretch
        ariaLabel={t({ en: "Likes and intros", km: "ការចូលចិត្ត និងការណែនាំ" })}
        value={tab}
        onChange={setTab}
        items={[
          { id: "likes", label: t({ en: "Likes", km: "ចូលចិត្ត" }), lang: locale },
          { id: "intros", label: t({ en: "Intros", km: "ការណែនាំ" }), lang: locale },
        ]}
      />
      <ReceivedGrid key={tab} tab={tab} />
    </>
  )
}

function ReceivedGrid({ tab }: { tab: Tab }) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const list = useCursorList(tab === "likes" ? snehKeys.likes : snehKeys.intros, (cursor) =>
    tab === "likes"
      ? api.dating.receivedLikes({ cursor, limit: 20 })
      : api.dating.receivedIntros({ cursor, limit: 20 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const [leaving, setLeaving] = useState<Set<string>>(new Set())
  const [match, setMatch] = useState<{ card: DatingCardResponse; conversationId: string | null } | null>(null)
  const [open, setOpen] = useState<ReceivedLikeResponse | null>(null)

  async function act(item: ReceivedLikeResponse, kind: "like" | "pass") {
    const id = item.profile.userId
    setOpen(null)
    setLeaving((s) => new Set(s).add(id))
    // Let the tile collapse, then drop it from the list
    const removeLater = setTimeout(() => list.update((items) => items.filter((x) => x.profile.userId !== id)), 260)
    try {
      if (kind === "like") {
        const res = await api.dating.like(id)
        if (res.matched) {
          setMatch({ card: item.profile, conversationId: res.conversationId })
          void mutate(snehKeys.matches)
        }
      } else {
        await api.dating.pass(id)
      }
      void mutate(snehKeys.likesCount)
    } catch (e) {
      if (hasCode(e, "ALREADY_ACTED")) return
      clearTimeout(removeLater)
      setLeaving((s) => {
        const n = new Set(s)
        n.delete(id)
        return n
      })
      void list.refresh()
      toast.error(t({ en: "Couldn’t do that", km: "មិនអាចធ្វើបានទេ" }), { description: errorMessage(e, locale) })
    }
  }

  if (list.isLoading && list.items.length === 0) return <SnehLikesGridSkeleton />
  if (list.error && list.items.length === 0) {
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  }
  if (list.items.length === 0) {
    return (
      <div className="mt-4 animate-fade-in rounded-[24px] border border-line bg-surface">
        <EmptyState
          icon={tab === "likes" ? <Heart /> : <Sparkles />}
          title={
            tab === "likes"
              ? t({ en: "No likes yet", km: "មិនទាន់មានការចូលចិត្ត" })
              : t({ en: "No intros yet", km: "មិនទាន់មានការណែនាំ" })
          }
          description={t({
            en: "A few clear photos and a prompt answer help people say hello.",
            km: "រូបថតច្បាស់ៗ និងចម្លើយសំណួរ ជួយឱ្យមនុស្សនិយាយសួស្តី។",
          })}
        />
      </div>
    )
  }
  return (
    <>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.items.map((item, i) => {
          const c = item.profile
          const gone = leaving.has(c.userId)
          return (
            <li
              key={c.userId}
              style={staggerStyle(i, firstLoad)}
              className={cn(
                "overflow-hidden rounded-[24px] border border-line bg-surface transition-[transform,opacity] duration-standard ease-exit",
                firstLoad && "animate-enter stagger",
                gone && "scale-90 opacity-0",
              )}
            >
              <button
                type="button"
                onClick={() => setOpen(item)}
                className="relative block aspect-[4/5] w-full text-left outline-none focus-visible:shadow-focus"
                aria-label={nameAge(c)}
              >
                {c.photos[0]?.url ? (
                  <RemoteImage
                    src={c.photos[0].url}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 200px, calc(50vw - 22px)"
                    className="object-cover"
                    onExpired={() => void list.refresh()}
                  />
                ) : (
                  <NoPhoto name={c.displayName} className="text-[44px]" />
                )}
                <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.85))] p-3 pt-10 text-white">
                  <span className="block text-title-m">{nameAge(c)}</span>
                  <span
                    lang={item.introMessage && hasKhmer(item.introMessage) ? "km" : locale}
                    className="line-clamp-2 block text-caption text-white/85"
                  >
                    {item.introMessage ? `“${item.introMessage}”` : <RelativeTime iso={item.createdAt} long />}
                  </span>
                </span>
                {item.type === "intro" && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-pink px-2 py-0.5 text-label-s text-white">
                    <Sparkles className="size-3" /> {t({ en: "Intro", km: "ណែនាំ" })}
                  </span>
                )}
              </button>
              <div className="flex gap-1.5 p-2">
                <Button
                  size="icon"
                  variant="outline"
                  className="shrink-0 press"
                  aria-label={t({ en: `Pass on ${c.displayName}`, km: `រំលង ${c.displayName}` })}
                  onClick={() => void act(item, "pass")}
                  disabled={gone}
                >
                  <X />
                </Button>
                <Button className="flex-1 press" onClick={() => void act(item, "like")} disabled={gone} lang={locale}>
                  <HeartHandshake /> {t({ en: "Like back", km: "ចូលចិត្តវិញ" })}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      <ListFooter list={list} skeleton={<SnehLikesGridSkeleton count={2} className="mt-3" />} />
      <ProfileSheet item={open} onClose={() => setOpen(null)} onAct={act} />
      <MatchDialog match={match} onClose={() => setMatch(null)} />
    </>
  )
}

/** Full card for a person who liked you, with their intro message on top. */
function ProfileSheet({
  item,
  onClose,
  onAct,
}: {
  item: ReceivedLikeResponse | null
  onClose: () => void
  onAct: (item: ReceivedLikeResponse, kind: "like" | "pass") => void
}) {
  const { t, locale } = useLocale()
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        size="md"
        frameClassName="border-0 bg-transparent shadow-none sm:max-w-[460px] [&>[data-slot=dialog-handle]>span]:bg-white/70"
        className="gap-3 px-3 sm:px-0"
      >
        <DialogTitle className="sr-only">{item ? nameAge(item.profile) : ""}</DialogTitle>
        <DialogDescription className="sr-only">
          {t({ en: "This person liked you", km: "មនុស្សនេះចូលចិត្តអ្នក" })}
        </DialogDescription>
        {item?.introMessage && (
          <div className="rounded-[20px] bg-surface px-4 py-3 shadow-md">
            <p
              lang={locale}
              className="flex items-center gap-1.5 text-overline text-pink uppercase [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
            >
              <Sparkles className="size-3.5" /> {t({ en: "Their intro", km: "ការណែនាំរបស់ពួកគេ" })}
            </p>
            {item.promptAnswer && (
              <p lang={locale} className="mt-1 text-caption text-faint">
                {t({ en: "Replying to your prompt: ", km: "ឆ្លើយតបនឹងសំណួររបស់អ្នក៖ " })}
                {locale === "km" && item.promptAnswer.promptKm
                  ? item.promptAnswer.promptKm
                  : item.promptAnswer.promptEn}
              </p>
            )}
            <p lang={hasKhmer(item.introMessage) ? "km" : undefined} className="mt-1 text-body-l">
              {item.introMessage}
            </p>
          </div>
        )}
        {item && <SnehCard card={item.profile} static className="max-w-none" />}
        {item && (
          <div className="flex gap-2">
            <Button
              variant="white"
              size="lg"
              className="flex-1 press"
              onClick={() => onAct(item, "pass")}
              lang={locale}
            >
              <X /> {t({ en: "Pass", km: "រំលង" })}
            </Button>
            <Button size="lg" className="flex-1 press" onClick={() => onAct(item, "like")} lang={locale}>
              <HeartHandshake /> {t({ en: "Like back", km: "ចូលចិត្តវិញ" })}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
