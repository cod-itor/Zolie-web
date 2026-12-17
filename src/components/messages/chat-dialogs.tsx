"use client"

/** New message (pick one person → POST /conversations) and new group (pick people + title → POST /conversations/groups). */
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Camera, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { keys } from "@/lib/api/keys"
import { uploadMedia } from "@/lib/api/upload"
import { useLocale } from "@/lib/i18n/locale"
import type { UserSummaryResponse } from "@/types/api"

import { distributeConversation } from "./chat-live"
import { MAX_GROUP_MEMBERS, MAX_GROUP_TITLE } from "./chat-utils"
import { SuggestedPeople, UserPicker } from "./user-picker"

export function NewChatDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate, cache } = useSWRConfig()
  const [busy, setBusy] = useState<string | null>(null)

  async function start(u: UserSummaryResponse) {
    if (busy) return
    setBusy(u.id)
    try {
      const c = await api.conversations.open(u.id)
      void mutate(keys.conversation(c.id), c, { revalidate: false })
      if (c.lastMessage) distributeConversation({ mutate, cache }, c)
      onOpenChange(false)
      router.push(`/messages/${c.id}`)
    } catch (e) {
      toast.error(t({ en: "Couldn’t start this chat", km: "មិនអាចចាប់ផ្តើមការជជែកនេះទេ" }), {
        description: errorMessage(e, locale),
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{t({ en: "New message", km: "សារថ្មី" })}</DialogTitle>
          <DialogDescription>
            {t({ en: "Who do you want to chat with?", km: "តើអ្នកចង់ជជែកជាមួយអ្នកណា?" })}
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <UserPicker selected={[]} onToggle={start} autoFocus idle={<SuggestedPeople onPick={start} />} />
          {busy && (
            <div className="absolute inset-0 flex animate-fade-in items-center justify-center bg-surface/60">
              <Loader2 className="size-6 animate-spin text-brand-text" />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function NewGroupDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate, cache } = useSWRConfig()
  const [step, setStep] = useState<"people" | "details">("people")
  const [people, setPeople] = useState<UserSummaryResponse[]>([])
  const [title, setTitle] = useState("")
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function reset(o: boolean) {
    onOpenChange(o)
    if (!o) {
      setStep("people")
      setPeople([])
      setTitle("")
      setPhoto(null)
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || people.length === 0 || busy) return
    setBusy(true)
    try {
      const avatarMediaId = photo ? (await uploadMedia(photo.file, "avatar")).mediaId : undefined
      const c = await api.conversations.createGroup({
        title: title.trim(),
        memberIds: people.map((p) => p.id),
        ...(avatarMediaId ? { avatarMediaId } : {}),
      })
      void mutate(keys.conversation(c.id), c, { revalidate: false })
      distributeConversation({ mutate, cache }, c)
      reset(false)
      router.push(`/messages/${c.id}`)
    } catch (err) {
      toast.error(t({ en: "Couldn’t create the group", km: "មិនអាចបង្កើតក្រុមបានទេ" }), {
        description: errorMessage(err, locale),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{t({ en: "New group", km: "ក្រុមថ្មី" })}</DialogTitle>
          <DialogDescription>
            {step === "people"
              ? t({ en: "Add people to the group.", km: "បន្ថែមមនុស្សទៅក្រុម។" })
              : t({ en: "Name your group.", km: "ដាក់ឈ្មោះក្រុមរបស់អ្នក។" })}
          </DialogDescription>
        </DialogHeader>

        {step === "people" ? (
          <div key="people" className="flex animate-fade-in flex-col gap-4">
            <UserPicker
              multiple
              autoFocus
              max={MAX_GROUP_MEMBERS - 1}
              selected={people}
              onToggle={(u) =>
                setPeople((p) => (p.some((x) => x.id === u.id) ? p.filter((x) => x.id !== u.id) : [...p, u]))
              }
            />
            <DialogFooter>
              <Button className="press" disabled={people.length === 0} onClick={() => setStep("details")}>
                {t({ en: `Next · ${people.length}`, km: `បន្ទាប់ · ${people.length}` })}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form key="details" onSubmit={create} className="flex animate-fade-in flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative flex size-24 press items-center justify-center overflow-hidden rounded-full bg-sunrise text-white outline-none focus-visible:shadow-focus"
              aria-label={t({ en: "Add a group photo", km: "បន្ថែមរូបក្រុម" })}
            >
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.url} alt="" className="size-full object-cover" />
              ) : (
                <Camera className="size-8" />
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) setPhoto({ file: f, url: URL.createObjectURL(f) })
                e.target.value = ""
              }}
            />
            <label className="w-full">
              <span className="sr-only">{t({ en: "Group name", km: "ឈ្មោះក្រុម" })}</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={MAX_GROUP_TITLE}
                autoFocus
                placeholder={t({ en: "Group name", km: "ឈ្មោះក្រុម" })}
                className="h-12 w-full rounded-[14px] border-[1.5px] border-line-default bg-surface px-4 text-title-m outline-none focus:border-primary focus:shadow-focus"
              />
            </label>
            <ul className="flex flex-wrap justify-center gap-1">
              {people.map((p) => (
                <li key={p.id} title={p.displayName}>
                  <UserAvatar src={p.avatarUrl} name={p.displayName} alt={p.displayName} size={32} />
                </li>
              ))}
            </ul>
            <DialogFooter className="self-stretch">
              <Button type="button" variant="outline" onClick={() => setStep("people")}>
                {t({ en: "Back", km: "ថយក្រោយ" })}
              </Button>
              <Button type="submit" className="press" disabled={!title.trim() || busy}>
                {busy && <Loader2 className="animate-spin" />}
                {t({ en: "Create", km: "បង្កើត" })}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
