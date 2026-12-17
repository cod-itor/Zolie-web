"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Clock, MessageSquareText, Sparkles } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { snehDecision } from "@/lib/api/mutations"
import { cn } from "@/lib/utils"
import { av } from "@/mocks/users"
import type { DatingCardResponse } from "@/types/api"

import { SnehCard } from "./sneh-card"

/** Today’s picks: pass / intro / like with keyboard shortcuts (Figma: Sneh · Today’s picks + Send intro + It’s a match + Picks done). */
export function SnehPicks({ cards }: { cards: DatingCardResponse[] }) {
  const router = useRouter()
  const [index, setIndex] = useState(0)
  const [introOpen, setIntroOpen] = useState(false)
  const [introsLeft, setIntrosLeft] = useState(1)
  const [match, setMatch] = useState<DatingCardResponse | null>(null)
  const card = cards[index]
  const total = 5
  const left = total - 2 - index

  const advance = () => setIndex((i) => i + 1)
  const pass = () => (void snehDecision(card.id, "PASS"), advance())
  const like = () => {
    void snehDecision(card.id, "LIKE")
    if (index === 0) setMatch(card)
    else advance()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card || introOpen || match || (e.target as HTMLElement).closest("input,textarea")) return
      if (e.key === "ArrowLeft") pass()
      if (e.key === "ArrowRight") like()
      if (e.key.toLowerCase() === "i" && introsLeft > 0) {
        e.preventDefault()
        setIntroOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  return (
    <>
      <div className="mt-5 flex items-center gap-4 rounded-[20px] border border-line bg-surface px-4 py-3">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={cn("h-1.5 w-6 rounded-full", i < total - Math.max(0, left) ? "bg-pink" : "bg-subtle")}
            />
          ))}
        </div>
        <p className="flex-1 text-body-s text-muted-foreground">
          {left > 0
            ? `${left} of ${total} picks left today · new picks in 14h`
            : "That’s all for today · new picks in 14h"}
        </p>
        <span className="flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-label-s text-on-soft">
          <Sparkles className="size-3.5" /> {introsLeft} intro left
        </span>
      </div>

      {card ? (
        <div className="mt-5 flex flex-col items-center">
          <SnehCard
            key={card.id}
            card={card}
            onPass={pass}
            onLike={like}
            onIntro={() => (introsLeft > 0 ? setIntroOpen(true) : toast("You’ve used today’s intro"))}
          />
          <p className="mt-4 hidden items-center gap-4 text-caption text-faint md:flex" aria-hidden="true">
            <span className="flex items-center gap-1.5">
              <kbd className="rounded-md border border-line-default bg-surface px-1.5">←</kbd> Pass
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded-md border border-line-default bg-surface px-1.5">I</kbd> Intro
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded-md border border-line-default bg-surface px-1.5">→</kbd> Like
            </span>
          </p>
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center rounded-[28px] border border-line bg-surface px-6 py-14 text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-pink-soft text-pink">
            <Clock className="size-9" />
          </span>
          <h2 className="mt-5 text-h3">You’re done for today</h2>
          <p className="mt-2 max-w-sm text-body-m text-muted-foreground">
            Five picks a day keeps it thoughtful. New picks arrive in 14 hours — meanwhile, say hi to your matches.
          </p>
          <div className="mt-6 flex gap-2">
            <Button asChild>
              <Link href="/sneh/matches">
                <MessageSquareText /> See matches
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/sneh/profile">Improve my profile</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Send intro */}
      <Dialog open={introOpen} onOpenChange={setIntroOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <IntroForm
            card={card}
            onSent={() => {
              setIntroOpen(false)
              setIntrosLeft(0)
              toast.success(`Intro sent to ${card?.name}`, { description: "If they like you back, you’ll match." })
              advance()
            }}
          />
        </DialogContent>
      </Dialog>

      {/* It's a match */}
      <Dialog open={!!match} onOpenChange={(o) => !o && (setMatch(null), advance())}>
        <DialogContent
          showCloseButton={false}
          className="overflow-hidden border-0 bg-[linear-gradient(140deg,#f43f6e,#7b2ff2_70%,#4c1d95)] p-8 text-center text-white sm:max-w-[420px]"
        >
          <Sparkles className="mx-auto size-8" />
          <DialogTitle className="text-[40px] leading-[48px] font-extrabold tracking-[-0.02em] text-white">
            It’s a match!
          </DialogTitle>
          <DialogDescription className="text-body-l text-white/90">
            You and {match?.name} both said yes.
          </DialogDescription>
          <div className="my-2 flex justify-center">
            {[av("sreypich"), match?.photos[0] ?? ""].map((src, i) => (
              <span
                key={i}
                className={cn(
                  "relative h-[150px] w-[118px] overflow-hidden rounded-[20px] border-[3px] border-white shadow-lg",
                  i ? "-ml-4 rotate-6" : "-rotate-6",
                )}
              >
                {src && <Image src={src} alt="" fill sizes="118px" className="object-cover" />}
              </span>
            ))}
          </div>
          <p className="mx-auto rounded-full bg-white/15 px-3 py-1 text-label-s">
            {match?.sharedInterests.join(" · ")}
          </p>
          <Button
            variant="white"
            size="lg"
            className="mt-2 w-full text-brand"
            onClick={() => router.push("/messages/c_sophea")}
          >
            <MessageSquareText /> Say hi to {match?.name}
          </Button>
          <button
            type="button"
            className="text-label-l text-white/90 hover:underline"
            onClick={() => (setMatch(null), advance())}
          >
            Keep browsing
          </button>
        </DialogContent>
      </Dialog>
    </>
  )
}

function IntroForm({ card, onSent }: { card?: DatingCardResponse; onSent: () => void }) {
  const [text, setText] = useState("")
  if (!card) return null
  const prompt = card.prompts[0]
  const ideas = [
    "Bai sach chrouk at Phsar Kandal? 🍚",
    "Which river do you ride along? 🚲",
    "That sounds like the perfect Sunday",
  ]
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim().length < 2) return
        void snehDecision(card.id, "INTRO", text)
        onSent()
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center gap-3">
        <span className="relative size-14 overflow-hidden rounded-[16px]">
          <Image src={card.photos[0]} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <div>
          <DialogTitle className="text-title-l">Send an intro to {card.name}</DialogTitle>
          <DialogDescription className="text-body-s text-muted-foreground">
            One intro a day — make it count. They’ll see it before they decide.
          </DialogDescription>
        </div>
      </div>
      {prompt && (
        <div className="rounded-[16px] bg-subtle px-4 py-3">
          <p className="text-overline text-brand-text uppercase">Replying to: {prompt.promptEn}</p>
          <p lang="km" className="font-khmer text-km-body">
            {prompt.answer}
          </p>
        </div>
      )}
      <div>
        <label htmlFor="intro" className="sr-only">
          Your intro
        </label>
        <Textarea
          id="intro"
          autoFocus
          rows={3}
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say something about their answer…"
        />
        <p className="mt-1 text-right text-caption text-faint">{text.length} / 200</p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {ideas.map((i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => setText(i)}
              className="rounded-full border border-line-default px-3 py-1.5 text-label-s hover:bg-subtle"
            >
              {i}
            </button>
          </li>
        ))}
      </ul>
      <Button type="submit" size="lg" disabled={text.trim().length < 2}>
        <Sparkles /> Send intro
      </Button>
    </form>
  )
}
