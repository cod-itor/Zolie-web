"use client"

/**
 * Save a post or clip into one of your collections (cross-area: used by feed, Clips and the Saved tab).
 *
 *   <SaveToCollectionDialog target={{ postId: post.id }} open={open} onOpenChange={setOpen} />
 *
 *   GET /me/collections (accountKeys.collections) · PUT /me/collections/{id}/items {postId|reelId}
 *   POST /me/collections {name} then add. Optimistic check + item count, rolled back with a toast.
 */
import { useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Check, FolderOpen, Loader2, Plus } from "lucide-react"

import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { CollectionResponse } from "@/types/api"

import { accountKeys, bumpCollection, COLLECTION_NAME_MAX, validCollectionName } from "./profile-utils"

export type CollectionTarget = { postId?: string; reelId?: string }

export function SaveToCollectionDialog({
  target,
  open,
  onOpenChange,
}: {
  target: CollectionTarget
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const {
    data,
    error,
    isLoading,
    mutate: reload,
  } = useApi(open ? accountKeys.collections : null, () => api.collections.list())
  const [added, setAdded] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)

  // Fresh state each time it opens (adjust during render, no effect)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setAdded([])
      setCreating(false)
      setName("")
    }
  }

  const item = target.postId ? { postId: target.postId } : { reelId: target.reelId }
  const patch = (fn: (l: CollectionResponse[]) => CollectionResponse[]) =>
    void mutate<CollectionResponse[]>(accountKeys.collections, (l) => (l ? fn(l) : l), { revalidate: false })

  async function add(c: CollectionResponse) {
    if (added.includes(c.id)) return
    setAdded((a) => [...a, c.id])
    patch((l) => bumpCollection(l, c.id, 1))
    try {
      await api.collections.addItem(c.id, item)
      void mutate(accountKeys.collectionItems(c.id))
      toast.success(t({ en: `Saved to ${c.name}`, km: `បានរក្សាទុកក្នុង ${c.name}` }))
    } catch (e) {
      setAdded((a) => a.filter((x) => x !== c.id))
      patch((l) => bumpCollection(l, c.id, -1))
      toast.error(t({ en: `Couldn’t save to ${c.name}`, km: `មិនអាចរក្សាទុកក្នុង ${c.name} បានទេ` }), {
        description: errorMessage(e, locale),
      })
    }
  }

  async function create() {
    if (!validCollectionName(name) || busy) return
    setBusy(true)
    try {
      const c = await api.collections.create(name.trim())
      patch((l) => [...l, c])
      setCreating(false)
      setName("")
      await add(c)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-[420px]" lang={locale}>
        <div className="border-b border-line px-5 pt-5 pb-4">
          <DialogTitle>{t({ en: "Save to collection", km: "រក្សាទុកក្នុងបណ្តុំ" })}</DialogTitle>
          <DialogDescription className="text-caption text-faint">
            {t({ en: "Only you can see your collections", km: "មានតែអ្នកទេដែលឃើញបណ្តុំរបស់អ្នក" })}
          </DialogDescription>
        </div>

        <div className="max-h-[min(50dvh,360px)] overflow-y-auto p-2">
          {isLoading && !data ? (
            <div className="flex flex-col gap-2 p-2" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-11 rounded-[12px]" />
                  <Skeleton className="h-4 w-40 rounded-full" />
                </div>
              ))}
            </div>
          ) : error && !data ? (
            <InlineError compact error={error} onRetry={() => void reload()} />
          ) : data?.length === 0 && !creating ? (
            <div className="flex animate-fade-in flex-col items-center px-4 py-8 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-text">
                <FolderOpen className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-title-s">{t({ en: "No collections yet", km: "មិនទាន់មានបណ្តុំ" })}</p>
              <p className="mt-1 text-body-s text-muted-foreground">
                {t({
                  en: "Group saved posts and clips — like “Weekend trips”.",
                  km: "ដាក់ការបង្ហោះ និងក្លីបដែលបានរក្សាទុកជាក្រុម។",
                })}
              </p>
            </div>
          ) : (
            <ul className="flex flex-col">
              {data?.map((c) => {
                const on = added.includes(c.id)
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => void add(c)}
                      className="flex w-full press items-center gap-3 rounded-[14px] px-2 py-2 text-left transition-colors duration-micro outline-none hover:bg-subtle focus-visible:shadow-focus"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-soft text-brand-text">
                        <FolderOpen className="size-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-title-s">{c.name}</span>
                        <span className="block text-caption text-faint">
                          {t({ en: `${c.itemCount} saved`, km: `បានរក្សាទុក ${c.itemCount}` })}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full border-2 transition-colors duration-standard",
                          on ? "animate-pop border-primary bg-primary text-white" : "border-line-strong",
                        )}
                      >
                        {on && <Check className="size-4" />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-line p-3">
          {creating ? (
            <form
              className="flex animate-fade-in gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void create()
              }}
            >
              <label htmlFor="new-collection-name" className="sr-only">
                {t({ en: "Collection name", km: "ឈ្មោះបណ្តុំ" })}
              </label>
              <Input
                id="new-collection-name"
                autoFocus
                value={name}
                maxLength={COLLECTION_NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                placeholder={t({ en: "e.g. Weekend trips", km: "ឧ. ដំណើរចុងសប្តាហ៍" })}
              />
              <Button type="submit" className="press" disabled={!validCollectionName(name) || busy}>
                {busy && <Loader2 className="animate-spin" />} {t({ en: "Create", km: "បង្កើត" })}
              </Button>
            </form>
          ) : (
            <div className="flex justify-between gap-2">
              <Button variant="ghost" className="press" onClick={() => setCreating(true)}>
                <Plus /> {t({ en: "New collection", km: "បណ្តុំថ្មី" })}
              </Button>
              <Button variant="outline" className="press" onClick={() => onOpenChange(false)}>
                {t({ en: "Done", km: "រួចរាល់" })}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
