"use client"

/** Owner edit: caption, audience, comments on/off, hide like count (PATCH /posts/{id}). */
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { useLocale } from "@/lib/i18n/locale"
import type { PostResponse, UpdatePostRequest, Visibility } from "@/types/api"

import { VisibilityPicker } from "./visibility-picker"

const MAX_CAPTION = 2200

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
  // Reset the fields from the latest post every time the dialog opens
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setCaption(post.caption ?? "")
      setVisibility(post.visibility)
      setComments(post.commentsEnabled)
      setHideLikes(post.hideLikeCount)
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
      <DialogContent className="gap-0 p-0 sm:max-w-[520px]">
        <div className="border-b border-line px-6 py-5">
          <DialogTitle lang={locale} className="text-title-l">
            {t({ en: "Edit post", km: "កែការបង្ហោះ" })}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t({ en: "Change the caption and who can see it", km: "ប្តូរចំណងជើង និងអ្នកដែលអាចមើលឃើញ" })}
          </DialogDescription>
        </div>
        <div className="flex flex-col gap-5 p-6">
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
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button onClick={save} disabled={!valid || saving} className="press">
              {saving && <Loader2 className="animate-spin" />}
              {t({ en: "Save", km: "រក្សាទុក" })}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
