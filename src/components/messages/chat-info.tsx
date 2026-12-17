"use client"

/**
 * Chat info: 1:1 (profile, mute, shared media, clear, report, block) and groups
 * (rename, photo, members with roles, add / remove / make admin, leave).
 */
import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Ban,
  Bell,
  BellOff,
  Camera,
  Check,
  Ellipsis,
  Flag,
  Loader2,
  LogOut,
  Trash2,
  UserPlus,
  UserRound,
  X,
  Pin,
  PinOff,
} from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { ReportDialog } from "@/components/report/report-flow"
import { InlineError, ListFooter } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { uploadMedia } from "@/lib/api/upload"
import { useMe } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ConversationResponse, GroupMemberResponse, UserSummaryResponse } from "@/types/api"

import { chatKeys, dropConversation, infKey, patchConversation } from "./chat-live"
import { chatWithHref, conversationTitle, MAX_GROUP_MEMBERS, MAX_GROUP_TITLE } from "./chat-utils"
import { ConversationAvatar } from "./conversation-list"
import { UserPicker } from "./user-picker"

type Confirm = { title: Copy; text: Copy; action: Copy; run: () => Promise<void> } | null

export function ChatInfo({ c, onClose }: { c: ConversationResponse; onClose?: () => void }) {
  const { t, locale } = useLocale()
  const me = useMe()
  const router = useRouter()
  const { mutate, cache } = useSWRConfig()
  const ctx = { mutate, cache }
  const isGroup = c.type === "group"
  const manager = isGroup && (c.myRole === "owner" || c.myRole === "admin")
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState(false)
  const [adding, setAdding] = useState(false)

  async function togglePin() {
    const next = !c.pinned
    await optimistic({
      apply: () => patchConversation(ctx, c.id, (x) => ({ ...x, pinned: next })),
      rollback: () => patchConversation(ctx, c.id, (x) => ({ ...x, pinned: !next })),
      request: () => (next ? api.conversations.pin(c.id) : api.conversations.unpin(c.id)),
      failMessage: t({ en: "Couldn’t change the pin", km: "មិនអាចខ្ទាស់បានទេ" }),
      locale,
    })
  }

  async function toggleMute() {
    const next = !c.muted
    await optimistic({
      apply: () => patchConversation(ctx, c.id, (x) => ({ ...x, muted: next })),
      rollback: () => patchConversation(ctx, c.id, (x) => ({ ...x, muted: !next })),
      request: () => (next ? api.conversations.mute(c.id) : api.conversations.unmute(c.id)),
      failMessage: t({ en: "Couldn’t change notifications", km: "មិនអាចប្តូរការជូនដំណឹងបានទេ" }),
      locale,
    })
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
      setConfirm(null)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(false)
    }
  }

  const clearChat: Confirm = {
    title: { en: "Clear this chat?", km: "សម្អាតការជជែកនេះ?" },
    text: {
      en: "Messages are removed for you only. The other person still sees them.",
      km: "សារត្រូវបានដកចេញសម្រាប់តែអ្នកប៉ុណ្ណោះ។ ម្នាក់ទៀតនៅតែឃើញ។",
    },
    action: { en: "Clear chat", km: "សម្អាត" },
    run: async () => {
      await api.conversations.clear(c.id)
      void mutate(infKey(keys.messages(c.id)), [{ items: [], nextCursor: null }], { revalidate: false })
      dropConversation(ctx, c.id)
      toast.success(t({ en: "Chat cleared", km: "បានសម្អាតការជជែក" }))
    },
  }
  const leave: Confirm = {
    title: { en: "Leave this group?", km: "ចាកចេញពីក្រុមនេះ?" },
    text: { en: "You won’t get new messages from this group.", km: "អ្នកនឹងមិនទទួលសារថ្មីពីក្រុមនេះទៀតទេ។" },
    action: { en: "Leave", km: "ចាកចេញ" },
    run: async () => {
      await api.conversations.leave(c.id)
      dropConversation(ctx, c.id)
      router.push("/messages")
    },
  }
  const block: Confirm | null = c.otherUser
    ? {
        title: { en: `Block ${c.otherUser.displayName}?`, km: `ប្លុក ${c.otherUser.displayName}?` },
        text: {
          en: "They won’t be able to message you or see your profile.",
          km: "គេនឹងមិនអាចផ្ញើសារ ឬមើលប្រវត្តិរូបរបស់អ្នកបានទេ។",
        },
        action: { en: "Block", km: "ប្លុក" },
        run: async () => {
          await api.users.block(c.otherUser!.id)
          dropConversation(ctx, c.id)
          router.push("/messages")
        },
      }
    : null

  const actions: { icon: typeof Bell; label: Copy; onClick: () => void; danger?: boolean; hidden?: boolean }[] = [
    {
      icon: UserRound,
      label: { en: "Profile", km: "ប្រវត្តិរូប" },
      onClick: () => c.otherUser && router.push(`/u/${c.otherUser.username}`),
      hidden: isGroup || !c.otherUser,
    },
    { icon: UserPlus, label: { en: "Add", km: "បន្ថែម" }, onClick: () => setAdding(true), hidden: !manager },
    {
      icon: c.muted ? Bell : BellOff,
      label: c.muted ? { en: "Unmute", km: "បើកសំឡេង" } : { en: "Mute", km: "បិទសំឡេង" },
      onClick: toggleMute,
    },
    {
      icon: c.pinned ? PinOff : Pin,
      label: c.pinned ? { en: "Unpin", km: "ឈប់ខ្ទាស់" } : { en: "Pin", km: "ខ្ទាស់" },
      onClick: togglePin,
      // Pinning is for the inbox (not requests / Sneh)
      hidden: c.isRequest || c.type === "dating",
    },
    { icon: Trash2, label: { en: "Clear", km: "សម្អាត" }, onClick: () => setConfirm(clearChat) },
    isGroup
      ? { icon: LogOut, label: { en: "Leave", km: "ចាកចេញ" }, onClick: () => setConfirm(leave), danger: true }
      : {
          icon: Ban,
          label: { en: "Block", km: "ប្លុក" },
          onClick: () => setConfirm(block),
          danger: true,
          hidden: !block,
        },
  ]

  return (
    <div className="flex flex-col items-center text-center">
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t({ en: "Close info", km: "បិទព័ត៌មាន" })}
          className="self-end"
          onClick={onClose}
        >
          <X />
        </Button>
      )}

      {isGroup ? (
        <GroupHeader c={c} manager={manager} />
      ) : (
        <>
          <ConversationAvatar c={c} size={88} />
          <p className="mt-3 text-title-l">{conversationTitle(c)}</p>
          {c.otherUser && <p className="text-caption text-faint">@{c.otherUser.username}</p>}
        </>
      )}

      <div className="mt-4 grid w-full grid-cols-3 gap-2 min-[380px]:grid-cols-4">
        {actions
          .filter((a) => !a.hidden)
          .map((a) => (
            <button
              key={a.label.en}
              type="button"
              onClick={a.onClick}
              className={cn(
                "flex press flex-col items-center gap-1 rounded-[14px] bg-subtle py-3 text-caption outline-none hover:bg-pressed focus-visible:shadow-focus",
                a.danger && "text-danger",
              )}
            >
              <a.icon className="size-5" /> {t(a.label)}
            </button>
          ))}
      </div>

      {!isGroup && c.otherUser && (
        <button
          type="button"
          onClick={() => setReport(true)}
          className="mt-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-label-s text-danger outline-none hover:bg-danger-soft focus-visible:shadow-focus"
        >
          <Flag className="size-4" /> {t({ en: "Report", km: "រាយការណ៍" })}
        </button>
      )}

      {isGroup && <Members c={c} meId={me.id} manager={manager} />}
      <SharedMedia id={c.id} />

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{confirm && t(confirm.title)}</DialogTitle>
            <DialogDescription>{confirm && t(confirm.text)}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => confirm && run(confirm.run)}>
              {busy && <Loader2 className="animate-spin" />}
              {confirm && t(confirm.action)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {c.otherUser && (
        <ReportDialog
          target={{ type: "user", id: c.otherUser.id, label: c.otherUser.displayName }}
          open={report}
          onOpenChange={setReport}
        />
      )}
      {isGroup && <AddMembers c={c} open={adding} onOpenChange={setAdding} />}
    </div>
  )
}

function GroupHeader({ c, manager }: { c: ConversationResponse; manager: boolean }) {
  const { t, locale } = useLocale()
  const { mutate, cache } = useSWRConfig()
  const [name, setName] = useState(c.title ?? "")
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const dirty = name.trim() !== (c.title ?? "") && !!name.trim()

  async function update(body: { title?: string; avatarMediaId?: string }) {
    const fresh = await api.conversations.updateGroup(c.id, body)
    patchConversation({ mutate, cache }, c.id, () => fresh)
    void mutate(keys.conversation(c.id), fresh, { revalidate: false })
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault()
    if (!dirty) return
    setSaving(true)
    try {
      await update({ title: name.trim() })
      toast.success(t({ en: "Group renamed", km: "បានប្តូរឈ្មោះក្រុម" }))
    } catch (err) {
      toast.error(errorMessage(err, locale))
    } finally {
      setSaving(false)
    }
  }

  async function changePhoto(file: File) {
    setUploading(true)
    try {
      const { mediaId } = await uploadMedia(file, "avatar")
      await update({ avatarMediaId: mediaId })
    } catch (err) {
      toast.error(t({ en: "Couldn’t change the photo", km: "មិនអាចប្តូររូបបានទេ" }), {
        description: errorMessage(err, locale),
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={!manager || uploading}
        onClick={() => fileRef.current?.click()}
        className="group/photo relative rounded-full outline-none focus-visible:shadow-focus"
        aria-label={manager ? t({ en: "Change group photo", km: "ប្តូររូបក្រុម" }) : undefined}
      >
        <ConversationAvatar c={c} size={88} />
        {manager && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity duration-micro group-hover/photo:opacity-100 group-focus-visible/photo:opacity-100">
            {uploading ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
          </span>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void changePhoto(f)
          e.target.value = ""
        }}
      />
      {manager ? (
        <form
          onSubmit={rename}
          className="mt-4 flex h-11 w-full items-center gap-2 rounded-[14px] border-[1.5px] border-line-default px-3 focus-within:border-primary focus-within:shadow-focus"
        >
          <label className="sr-only" htmlFor="group-name">
            {t({ en: "Group name", km: "ឈ្មោះក្រុម" })}
          </label>
          <input
            id="group-name"
            value={name}
            maxLength={MAX_GROUP_TITLE}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-title-m outline-none"
          />
          {dirty && (
            <button
              type="submit"
              disabled={saving}
              aria-label={t({ en: "Save name", km: "រក្សាទុកឈ្មោះ" })}
              className="flex size-7 animate-pop items-center justify-center rounded-full bg-primary text-white"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            </button>
          )}
        </form>
      ) : (
        <p className="mt-3 text-title-l">{conversationTitle(c)}</p>
      )}
      <p className="mt-1.5 text-caption text-faint">
        {t({ en: `Group · ${c.memberCount} members`, km: `ក្រុម · សមាជិក ${c.memberCount} នាក់` })}
      </p>
    </>
  )
}

const ROLE: Record<GroupMemberResponse["role"], Copy> = {
  owner: { en: "Owner", km: "ម្ចាស់" },
  admin: { en: "Admin", km: "អ្នកគ្រប់គ្រង" },
  member: { en: "Member", km: "សមាជិក" },
}

function Members({ c, meId, manager }: { c: ConversationResponse; meId: string; manager: boolean }) {
  const { t, locale } = useLocale()
  const { data, error, isLoading, mutate } = useApi(chatKeys.members(c.id), () => api.conversations.members(c.id))
  const owner = c.myRole === "owner"

  async function act(fn: () => Promise<GroupMemberResponse[] | void>, fail: Copy) {
    try {
      const res = await fn()
      if (res) void mutate(res, { revalidate: false })
      else void mutate()
    } catch (e) {
      toast.error(t(fail), { description: errorMessage(e, locale) })
    }
  }

  return (
    <section className="mt-5 w-full text-left">
      <h3 className="flex justify-between text-title-s">
        {t({ en: "Members", km: "សមាជិក" })}{" "}
        <span className="text-caption text-faint">{data?.length ?? c.memberCount}</span>
      </h3>
      {isLoading ? (
        <div className="mt-2 flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-3.5 w-32 rounded-full" />
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <InlineError compact error={error} onRetry={() => void mutate()} className="mt-2" />
      ) : (
        <ul className="mt-2 flex flex-col">
          {data?.map((m) => {
            const you = m.user.id === meId
            const canRemove = manager && !you && m.role !== "owner" && (owner || m.role === "member")
            const canRole = owner && !you && m.role !== "owner"
            return (
              <li key={m.user.id} className="flex animate-fade-in items-center gap-3 py-2">
                <UserAvatar src={m.user.avatarUrl} name={m.user.displayName} alt="" size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-title-s">
                    {m.user.displayName}
                    {you ? t({ en: " (you)", km: " (អ្នក)" }) : ""}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 inline-flex rounded-full px-2 text-label-s",
                      m.isRequest
                        ? "bg-sun-soft text-warning"
                        : m.role === "member"
                          ? "bg-subtle text-muted-foreground"
                          : "bg-brand-soft text-on-soft",
                    )}
                  >
                    {m.isRequest ? t({ en: "Invited", km: "បានអញ្ជើញ" }) : t(ROLE[m.role])}
                  </span>
                </span>
                {!you && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t({
                          en: `Options for ${m.user.displayName}`,
                          km: `ជម្រើសសម្រាប់ ${m.user.displayName}`,
                        })}
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/u/${m.user.username}`}>{t({ en: "View profile", km: "មើលប្រវត្តិរូប" })}</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={chatWithHref(m.user.id)}>{t({ en: "Message", km: "ផ្ញើសារ" })}</Link>
                      </DropdownMenuItem>
                      {canRole && (
                        <DropdownMenuItem
                          onSelect={() =>
                            act(
                              () => api.conversations.setRole(c.id, m.user.id, m.role === "admin" ? "member" : "admin"),
                              { en: "Couldn’t change the role", km: "មិនអាចប្តូរតួនាទីបានទេ" },
                            )
                          }
                        >
                          {m.role === "admin"
                            ? t({ en: "Remove as admin", km: "ដកចេញពីអ្នកគ្រប់គ្រង" })
                            : t({ en: "Make admin", km: "ធ្វើជាអ្នកគ្រប់គ្រង" })}
                        </DropdownMenuItem>
                      )}
                      {canRemove && (
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() =>
                            act(
                              async () => {
                                await api.conversations.removeMember(c.id, m.user.id)
                                void mutate((cur) => cur?.filter((x) => x.user.id !== m.user.id), { revalidate: false })
                              },
                              { en: "Couldn’t remove this person", km: "មិនអាចដកមនុស្សនេះបានទេ" },
                            )
                          }
                        >
                          {t({ en: "Remove from group", km: "ដកចេញពីក្រុម" })}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function AddMembers({
  c,
  open,
  onOpenChange,
}: {
  c: ConversationResponse
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const me = useMe()
  const { mutate } = useSWRConfig()
  const { data: members } = useApi(chatKeys.members(c.id), () => api.conversations.members(c.id))
  const [people, setPeople] = useState<UserSummaryResponse[]>([])
  const [busy, setBusy] = useState(false)
  const exclude = [me.id, ...(members ?? []).map((m) => m.user.id)]

  async function add() {
    setBusy(true)
    try {
      const res = await api.conversations.addMembers(
        c.id,
        people.map((p) => p.id),
      )
      void mutate(chatKeys.members(c.id), res, { revalidate: false })
      void mutate(keys.conversation(c.id))
      setPeople([])
      onOpenChange(false)
    } catch (e) {
      toast.error(t({ en: "Couldn’t add people", km: "មិនអាចបន្ថែមមនុស្សបានទេ" }), { description: errorMessage(e, locale) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{t({ en: "Add people", km: "បន្ថែមមនុស្ស" })}</DialogTitle>
          <DialogDescription>
            {t({ en: "New members can’t see earlier messages.", km: "សមាជិកថ្មីមិនអាចមើលសារមុនៗបានទេ។" })}
          </DialogDescription>
        </DialogHeader>
        <UserPicker
          multiple
          autoFocus
          exclude={exclude}
          max={Math.max(0, MAX_GROUP_MEMBERS - (members?.length ?? c.memberCount))}
          selected={people}
          onToggle={(u) =>
            setPeople((p) => (p.some((x) => x.id === u.id) ? p.filter((x) => x.id !== u.id) : [...p, u]))
          }
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t({ en: "Cancel", km: "បោះបង់" })}
          </Button>
          <Button className="press" disabled={people.length === 0 || busy} onClick={add}>
            {busy && <Loader2 className="animate-spin" />}
            {t({ en: `Add ${people.length || ""}`.trim(), km: `បន្ថែម ${people.length || ""}`.trim() })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SharedMedia({ id }: { id: string }) {
  const { t } = useLocale()
  const list = useCursorList(chatKeys.media(id), (cursor) => api.conversations.media(id, { cursor, limit: 18 }))
  const photos = list.items.filter((m) => m.media?.kind === "image")
  if (list.isLoading || (photos.length === 0 && !list.hasMore)) return null
  return (
    <section className="mt-5 w-full text-left">
      <h3 className="text-title-s">{t({ en: "Photos", km: "រូបថត" })}</h3>
      <ul className="mt-2 grid grid-cols-3 gap-1">
        {photos.map((m) => (
          <li key={m.id} className="relative aspect-square overflow-hidden rounded-[10px] bg-subtle">
            <RemoteImage
              src={m.media?.url}
              alt=""
              fill
              sizes="110px"
              className="object-cover"
              onExpired={() => void list.refresh()}
            />
          </li>
        ))}
      </ul>
      <ListFooter list={list} />
    </section>
  )
}
