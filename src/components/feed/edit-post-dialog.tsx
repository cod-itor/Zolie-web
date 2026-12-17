"use client"

/** Owner edit: caption, alt text per photo, audience, comments on/off, hide like count (PATCH /posts/{id}). */
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { RemoteImage } from "@/components/shared/remote-image"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { useLocale } from "@/lib/i18n/locale"
import type { PostResponse, UpdatePostRequest, Visibility } from "@/types/api"

import { VisibilityPicker } from "./visibility-picker"

const MAX_CAPTION = 2200
const MAX_ALT = 300

export function EditPostDialog({
  post,
  open,
  onOpenChange,
  onSaved,
}: {
  post: PostResponse
  open: boolean
  onOpenChange: (o: boolean) => void
  onSaved: (p: PostResponse) => void
}) {
  const { t, locale } = useLocale()
  const [caption, setCaption] = useState(post.caption ?? "")
  const [visibility, setVisibility] = useState<Visibility>(post.visibility)
  const [comments, setComments] = useState(post.commentsEnabled)
  const [hideLikes, setHideLikes] = useState(post.hideLikeCount)
  const [saving, setSaving] = useState(false)
  // Alt text per image (mediaId → text)
  const images = (post.media ?? []).filter((m) => m.kind === "image")
  const altOf = () => Object.fromEntries(images.map((m) => [m.id, m.altText ?? ""]))
  const [alts, setAlts] = useState<Record<string, string>>(altOf)
  // Reset the fields from the latest post every time the dialog opens
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setCaption(post.caption ?? "")
      setVisibility(post.visibility)
      setComments(post.commentsEnabled)
      setHideLikes(post.hideLikeCount)
      setAlts(altOf())
    }
  }

  const needsText = post.type === "text" || post.type === "poll"
  const valid = !needsText || caption.trim().length > 0

  async function save() {
    const body: UpdatePostRequest = {}
    if (caption !== (post.caption ?? "")) body.caption = caption
    if (visibility !== post.visibility) body.visibility = visibility
    if (comments !== post.commentsEnabled) body.commentsEnabled = comments
    if (hideLikes !== post.hideLikeCount) body.hideLikeCount = hideLikes
    // Only the alt texts that changed (an emptied one clears it)
    const changedAlts = Object.fromEntries(
      images
        .filter((m) => (alts[m.id] ?? "").trim() !== (m.altText ?? "").trim())
        .map((m) => [m.id, (alts[m.id] ?? "").trim().slice(0, MAX_ALT)]),
    )
    if (Object.keys(changedAlts).length) body.altTexts = changedAlts
    if (Object.keys(body).length === 0) return onOpenChange(false)
    setSaving(true)
    try {
      onSaved(await api.posts.update(post.id, body))
      toast.success(t({ en: "Post updated", km: "បានកែការបង្ហោះ" }))
      onOpenChange(false)
    } catch (e) {
      toast.error(t({ en: "Couldn’t save changes", km: "មិនអាចរក្សាទុកការកែប្រែបានទេ" }), {
        description: errorMessage(e, locale),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle lang={locale}>{t({ en: "Edit post", km: "កែការបង្ហោះ" })}</DialogTitle>
          <DialogDescription className="sr-only">
            {t({ en: "Change the caption and who can see it", km: "ប្តូរចំណងជើង និងអ្នកដែលអាចមើលឃើញ" })}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-5 pt-1">
          <label className="flex flex-col gap-2">
            <span lang={locale} className="text-label-m">
              {post.type === "text" ? t({ en: "Text", km: "អត្ថបទ" }) : t({ en: "Caption", km: "ចំណងជើង" })}
            </span>
            <Textarea
              value={caption}
              maxLength={MAX_CAPTION}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              lang={/[ក-៿]/.test(caption) ? "km" : undefined}
            />
            <span className="self-end text-caption text-faint tabular-nums">
              {caption.length}/{MAX_CAPTION}
            </span>
          </label>
          {images.length > 0 && (
            <div className="flex flex-col gap-3">
              <div>
                <p lang={locale} className="text-label-m">
                  {t({ en: "Describe your photos (alt text)", km: "ពិពណ៌នារូបថត (អត្ថបទជំនួស)" })}
                </p>
                <p lang={locale} className="text-caption text-faint">
                  {t({ en: "Helps people who use screen readers.", km: "ជួយអ្នកដែលប្រើកម្មវិធីអានអេក្រង់។" })}
                </p>
              </div>
              {images.map((m, i) => {
                const value = alts[m.id] ?? ""
                return (
                  <div key={m.id} className="flex items-start gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-[14px] bg-subtle">
                      <RemoteImage src={m.url} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <label htmlFor={`alt-${m.id}`} className="sr-only">
                        {t({ en: `Photo ${i + 1} of ${images.length}`, km: `រូប ${i + 1} នៃ ${images.length}` })}
                      </label>
                      <Textarea
                        id={`alt-${m.id}`}
                        rows={2}
                        maxLength={MAX_ALT}
                        value={value}
                        onChange={(e) => setAlts((a) => ({ ...a, [m.id]: e.target.value }))}
                        lang={/[\u1780-\u17FF]/.test(value) ? "km" : undefined}
                      />
                      <span className="self-end text-caption text-faint tabular-nums">
                        {value.length}/{MAX_ALT}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span lang={locale} className="text-label-m">
              {t({ en: "Who can see this", km: "អ្នកដែលអាចមើលឃើញ" })}
            </span>
            <VisibilityPicker value={visibility} onChange={setVisibility} />
          </div>
          <label className="flex items-center justify-between gap-3">
            <span lang={locale} className="text-label-m">
              {t({ en: "Allow comments", km: "អនុញ្ញាតមតិ" })}
            </span>
            <Switch checked={comments} onCheckedChange={setComments} />
          </label>
          <label className="flex items-center justify-between gap-3">
            <span lang={locale} className="text-label-m">
              {t({ en: "Hide reaction count from others", km: "លាក់ចំនួនប្រតិកម្មពីអ្នកដទៃ" })}
            </span>
            <Switch checked={hideLikes} onCheckedChange={setHideLikes} />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button onClick={save} disabled={!valid || saving} className="press">
              {saving && <Loader2 className="animate-spin" />}
              {t({ en: "Save", km: "រក្សាទុក" })}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
