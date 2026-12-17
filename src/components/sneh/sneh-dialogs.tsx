"use client"

/** Shared Sneh dialogs: send an intro, "It’s a match!", and the location explainer. */
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, LocateFixed, MapPin, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react"
import { toast } from "sonner"

import { RemoteImage } from "@/components/shared/remote-image"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { useMaybeMe } from "@/lib/auth/session"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingCardResponse, DatingLikeResponse } from "@/types/api"

import { MAX_INTRO, interestName, snehKeys } from "./sneh-data"

export type IntroOutcome = { result: DatingLikeResponse } | { alreadyActed: true }

/** POST /dating/intros {toUserId, message, promptAnswerId?}. */
export function IntroDialog({
  card,
  open,
  onOpenChange,
  onSent,
}: {
  card: DatingCardResponse | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onSent: (card: DatingCardResponse, outcome: IntroOutcome) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        {card && <IntroForm key={card.userId} card={card} onSent={(o) => onSent(card, o)} />}
      </DialogContent>
    </Dialog>
  )
}

function IntroForm({ card, onSent }: { card: DatingCardResponse; onSent: (o: IntroOutcome) => void }) {
  const { t, locale } = useLocale()
  const [text, setText] = useState("")
  const [promptId, setPromptId] = useState<string | null>(card.promptAnswers[0]?.id ?? null)
  const [busy, setBusy] = useState(false)
  const photo = card.photos[0]?.url

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy) return
    setBusy(true)
    try {
      const result = await api.dating.intro(card.userId, message, promptId ?? undefined)
      onSent({ result })
    } catch (err) {
      if (hasCode(err, "INTRO_ALREADY_SENT", "ALREADY_ACTED")) {
        toast(
          hasCode(err, "INTRO_ALREADY_SENT")
            ? t({
                en: `You already sent ${card.displayName} an intro`,
                km: `អ្នកបានផ្ញើការណែនាំទៅ ${card.displayName} រួចហើយ`,
              })
            : t({ en: `You already decided on ${card.displayName}`, km: `អ្នកបានសម្រេចលើ ${card.displayName} រួចហើយ` }),
        )
        onSent({ alreadyActed: true })
        return
      }
      toast.error(t({ en: "Couldn’t send your intro", km: "មិនអាចផ្ញើការណែនាំបានទេ" }), {
        description: errorMessage(err, locale),
      })
      setBusy(false)
    }
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-[16px] bg-subtle">
          <RemoteImage src={photo} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <div>
          <DialogTitle lang={locale}>
            {t({ en: `Send an intro to ${card.displayName}`, km: `ផ្ញើការណែនាំទៅ ${card.displayName}` })}
          </DialogTitle>
          <DialogDescription lang={locale} className="text-body-s text-muted-foreground">
            {t({
              en: "They’ll see your message before they decide. Make it about them.",
              km: "ពួកគេនឹងឃើញសាររបស់អ្នកមុនពេលសម្រេចចិត្ត។",
            })}
          </DialogDescription>
        </div>
      </div>
      {card.promptAnswers.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend lang={locale} className="mb-1 text-label-m">
            {t({ en: "Reply to", km: "ឆ្លើយតបទៅ" })}
          </legend>
          {card.promptAnswers.map((p) => (
            <label
              key={p.id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-[16px] border px-4 py-3 transition-colors duration-micro has-focus-visible:shadow-focus",
                promptId === p.id ? "border-primary bg-brand-soft" : "border-line hover:bg-subtle",
              )}
            >
              <input
                type="radio"
                name="prompt"
                checked={promptId === p.id}
                onChange={() => setPromptId(p.id)}
                className="mt-1 size-4 shrink-0 accent-[var(--zo-brand-primary)]"
              />
              <span className="min-w-0">
                <span
                  lang={locale}
                  className="block text-overline text-brand-text uppercase [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
                >
                  {locale === "km" && p.promptKm ? p.promptKm : p.promptEn}
                </span>
                <span lang={hasKhmer(p.answer) ? "km" : undefined} className="block text-body-m">
                  {p.answer}
                </span>
              </span>
            </label>
          ))}
          <label
            lang={locale}
            className="flex cursor-pointer items-center gap-3 px-1 text-body-s text-muted-foreground"
          >
            <input
              type="radio"
              name="prompt"
              checked={promptId === null}
              onChange={() => setPromptId(null)}
              className="size-4 accent-[var(--zo-brand-primary)]"
            />
            {t({ en: "Just a message", km: "សារធម្មតា" })}
          </label>
        </fieldset>
      )}
      <div>
        <label htmlFor="intro" className="sr-only">
          {t({ en: "Your intro", km: "ការណែនាំរបស់អ្នក" })}
        </label>
        <Textarea
          id="intro"
          autoFocus
          rows={3}
          maxLength={MAX_INTRO}
          value={text}
          lang={hasKhmer(text) ? "km" : undefined}
          onChange={(e) => setText(e.target.value)}
          placeholder={t({ en: "Say something about what they shared…", km: "និយាយអំពីអ្វីដែលពួកគេបានចែករំលែក…" })}
        />
        <p className="mt-1 text-right text-caption text-faint tabular-nums">
          {text.length} / {MAX_INTRO}
        </p>
      </div>
      {card.sharedInterests.length > 0 && (
        <p lang={locale} className="-mt-2 text-caption text-faint">
          {t({ en: "You both like: ", km: "អ្នកទាំងពីរចូលចិត្ត៖ " })}
          {card.sharedInterests.map((i) => interestName(i, locale)).join(" · ")}
        </p>
      )}
      <Button type="submit" size="lg" disabled={!text.trim() || busy} className="press" lang={locale}>
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {t({ en: "Send intro", km: "ផ្ញើការណែនាំ" })}
      </Button>
    </form>
  )
}

/** "It’s a match!" — opens the new conversation (/messages/{conversationId}). */
export function MatchDialog({
  match,
  onClose,
}: {
  match: { card: DatingCardResponse; conversationId: string | null } | null
  onClose: () => void
}) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const me = useMaybeMe()
  const profile = useApi(match ? snehKeys.profile : null, () => api.dating.profile())
  const mine = profile.data?.photos[0]?.url ?? me?.avatarUrl ?? null
  const card = match?.card
  return (
    <Dialog open={!!match} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        size="sm"
        frameClassName="border-0 bg-[linear-gradient(140deg,#f43f6e,#7b2ff2_70%,#4c1d95)] text-white [&>[data-slot=dialog-handle]>span]:bg-white/50"
        className="items-center px-8 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] text-center sm:p-8"
      >
        <Sparkles className="mx-auto size-8 animate-pop" />
        <DialogTitle
          lang={locale}
          className="animate-pop text-[40px] leading-[48px] font-extrabold tracking-[-0.02em] text-white"
        >
          {t({ en: "It’s a match!", km: "ត្រូវគ្នាហើយ!" })}
        </DialogTitle>
        <DialogDescription lang={locale} className="text-body-l text-white/90">
          {t({
            en: `You and ${card?.displayName} both said yes.`,
            km: `អ្នក និង ${card?.displayName} បាននិយាយថាបាទ/ចាស។`,
          })}
        </DialogDescription>
        <div className="my-2 flex justify-center">
          {[mine, card?.photos[0]?.url ?? null].map((src, i) => (
            <span
              key={i}
              className={cn(
                "relative h-[150px] w-[118px] animate-scale-in overflow-hidden rounded-[20px] border-[3px] border-white bg-white/20 shadow-lg",
                i ? "-ml-4 rotate-6 [animation-delay:90ms]" : "-rotate-6",
              )}
            >
              <RemoteImage
                src={src}
                alt=""
                fill
                sizes="118px"
                className="object-cover"
                placeholderClassName="bg-white/20"
              />
            </span>
          ))}
        </div>
        {card && card.sharedInterests.length > 0 && (
          <p lang={locale} className="mx-auto rounded-full bg-white/15 px-3 py-1 text-label-s">
            {card.sharedInterests.map((i) => interestName(i, locale)).join(" · ")}
          </p>
        )}
        <Button
          variant="white"
          size="lg"
          className="mt-2 w-full press text-brand"
          lang={locale}
          onClick={() => {
            const id = match?.conversationId
            onClose()
            router.push(id ? `/messages/${id}` : "/sneh/matches")
          }}
        >
          <MessageSquareText /> {t({ en: `Say hi to ${card?.displayName}`, km: `និយាយសួស្តីទៅ ${card?.displayName}` })}
        </Button>
        <button type="button" lang={locale} className="text-label-l text-white/90 hover:underline" onClick={onClose}>
          {t({ en: "Keep browsing", km: "បន្តមើល" })}
        </button>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Location explainer + PUT /dating/location from the browser’s geolocation.
 * The server rounds to ~1 km and others only ever see a distance band.
 */
export function LocationPrompt({ onDone, compact }: { onDone: () => void; compact?: boolean }) {
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  const [denied, setDenied] = useState(false)

  function share() {
    if (!("geolocation" in navigator)) {
      toast.error(t({ en: "This browser can’t share a location", km: "កម្មវិធីរុករកនេះមិនអាចចែករំលែកទីតាំងបានទេ" }))
      return
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.dating.updateLocation(pos.coords.latitude, pos.coords.longitude)
          toast.success(t({ en: "Location updated", km: "បានធ្វើបច្ចុប្បន្នភាពទីតាំង" }))
          onDone()
        } catch (e) {
          toast.error(errorMessage(e, locale))
        } finally {
          setBusy(false)
        }
      },
      (err) => {
        setBusy(false)
        if (err.code === err.PERMISSION_DENIED) setDenied(true)
        else toast.error(t({ en: "Couldn’t get your location. Try again.", km: "មិនអាចរកទីតាំងរបស់អ្នកបានទេ។" }))
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
    )
  }

  return (
    <div
      className={cn(
        "flex animate-scale-in flex-col items-center text-center",
        !compact && "mt-5 rounded-[28px] border border-line bg-surface px-6 py-12",
      )}
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-pink-soft text-pink">
        <MapPin className="size-9" />
      </span>
      <h2 lang={locale} className="mt-5 text-h3">
        {t({ en: "Share your area to see picks", km: "ចែករំលែកតំបន់របស់អ្នក ដើម្បីមើលការជ្រើសរើស" })}
      </h2>
      <ul lang={locale} className="mt-4 flex max-w-sm flex-col gap-2.5 text-left text-body-s text-muted-foreground">
        <li className="flex gap-2.5">
          <ShieldCheck className="size-[18px] shrink-0 text-brand-text" />
          {t({
            en: "We round it to about 1 km and never show it on a map.",
            km: "យើងបង្គត់វាត្រឹមប្រហែល ១ គ.ម. ហើយមិនដែលបង្ហាញលើផែនទីទេ។",
          })}
        </li>
        <li className="flex gap-2.5">
          <MapPin className="size-[18px] shrink-0 text-brand-text" />
          {t({
            en: "Others only see a range, like “2–5 km away”.",
            km: "អ្នកដទៃឃើញតែចន្លោះ ដូចជា «២–៥ គ.ម.»។",
          })}
        </li>
      </ul>
      {denied && (
        <p
          lang={locale}
          role="alert"
          className="mt-4 max-w-sm rounded-[14px] bg-warning-soft px-3 py-2 text-body-s text-warning"
        >
          {t({
            en: "Location is blocked for Zolie. Allow it in your browser’s site settings, then try again.",
            km: "ទីតាំងត្រូវបានរារាំង។ សូមអនុញ្ញាតក្នុងការកំណត់គេហទំព័រ ហើយព្យាយាមម្តងទៀត។",
          })}
        </p>
      )}
      <Button className="mt-6 press" onClick={share} disabled={busy} lang={locale}>
        {busy ? <Loader2 className="animate-spin" /> : <LocateFixed />}{" "}
        {t({ en: "Share my location", km: "ចែករំលែកទីតាំង" })}
      </Button>
      {!compact && (
        <Link href="/sneh/profile" lang={locale} className="mt-3 text-label-m text-muted-foreground hover:underline">
          {t({ en: "Not now", km: "មិនមែនឥឡូវ" })}
        </Link>
      )}
    </div>
  )
}
