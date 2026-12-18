"use client"

/**
 * Collections (own only):
 *   GET /me/collections · POST /me/collections {name} · PATCH /me/collections/{id} {name} · DELETE /me/collections/{id}
 *   GET /me/collections/{id}/items (cursor) · DELETE /me/collections/{id}/items?postId|reelId
 * Writes are optimistic with rollback; removed tiles collapse out.
 */
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { ArrowLeft, Bookmark, Ellipsis, FolderOpen, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import type { CollectionResponse } from "@/types/api"

import { CollectionSkeleton, TileGridSkeleton, TileRowSkeleton } from "./page-skeletons"
import { PostTile, ReelTile } from "./profile-grid"
import { SavedGrid } from "./saved-grid"
import { useEntrance } from "./use-entrance"
import {
  accountKeys,
  bumpCollection,
  COLLECTION_NAME_MAX,
  collectionEntries,
  renameCollection,
  validCollectionName,
} from "./profile-utils"

const GRADIENTS = [
  "linear-gradient(135deg,#7b2ff2,#f43f6e)",
  "linear-gradient(135deg,#f5a524,#f43f6e)",
  "linear-gradient(135deg,#0ea5e9,#7b2ff2)",
  "linear-gradient(135deg,#22c55e,#0ea5e9)",
]
const gradientFor = (id: string) => GRADIENTS[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % GRADIENTS.length]

export function CollectionsGrid({ username }: { username: string }) {
  const { t, locale } = useLocale()
  const [newOpen, setNewOpen] = useState(false)
  const { data, error, isLoading, mutate } = useApi(accountKeys.collections, () => api.collections.list())
  const firstLoad = useEntrance(!isLoading && !!data?.length, !!data?.length)

  if (isLoading && !data)
    return (
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i}>
            <Skeleton className="aspect-square rounded-[20px]" />
            <Skeleton className="mt-2 h-4 w-2/3 rounded-full" />
          </li>
        ))}
      </ul>
    )
  if (error && !data) return <InlineError className="mt-4" error={error} onRetry={() => void mutate()} />

  return (
    <>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {/* Saved = the default collection (everything you bookmark), always first */}
        <li className={firstLoad ? "animate-enter stagger" : undefined}>
          <Link
            href={`/u/${username}/collections/saved`}
            className="group block rounded-[20px] outline-none focus-visible:shadow-focus"
          >
            <span className="flex aspect-square items-center justify-center rounded-[20px] bg-brand-soft text-brand-text transition-transform duration-standard ease-enter group-hover:scale-[1.02]">
              <Bookmark className="size-9" aria-hidden="true" />
            </span>
            <span className="mt-2 block truncate text-title-s">{t({ en: "Saved", km: "បានរក្សាទុក" })}</span>
            <span className="block text-caption text-faint" lang={locale}>
              {t({ en: "Everything you save", km: "អ្វីៗដែលអ្នករក្សាទុក" })}
            </span>
          </Link>
        </li>
        {data?.map((c, i) => (
          <li
            key={c.id}
            style={staggerStyle(i + 1, firstLoad)}
            className={firstLoad ? "animate-enter stagger" : undefined}
          >
            <Link
              href={`/u/${username}/collections/${c.id}`}
              className="group block rounded-[20px] outline-none focus-visible:shadow-focus"
            >
              <span
                className="flex aspect-square items-center justify-center rounded-[20px] text-white transition-transform duration-standard ease-enter group-hover:scale-[1.02]"
                style={{ background: gradientFor(c.id) }}
              >
                <FolderOpen className="size-9 opacity-90" aria-hidden="true" />
              </span>
              <span className="mt-2 block truncate text-title-s">{c.name}</span>
              <span className="block text-caption text-faint" lang={locale}>
                {c.itemCount > 0
                  ? t({ en: `${c.itemCount} saved`, km: `បានរក្សាទុក ${c.itemCount}` })
                  : t({ en: "Empty", km: "ទទេ" })}
              </span>
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="flex aspect-square w-full press flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-line-default text-label-m text-muted-foreground transition-colors outline-none hover:border-primary hover:text-brand-text focus-visible:shadow-focus"
          >
            <Plus className="size-6" /> {t({ en: "New collection", km: "បណ្តុំថ្មី" })}
          </button>
        </li>
      </ul>
      {data?.length === 0 && (
        <p className="mt-4 text-center text-body-s text-muted-foreground">
          {t({
            en: "Group saved posts and clips — like “Weekend trips” or “Eat this”.",
            km: "ដាក់ការបង្ហោះ និងក្លីបដែលបានរក្សាទុកជាក្រុម។",
          })}
        </p>
      )}
      <NewCollectionDialog open={newOpen} onOpenChange={setNewOpen} />
    </>
  )
}

/** Name dialog used for "New collection" and "Rename". */
function NameDialog({
  open,
  onOpenChange,
  title,
  initial = "",
  submitLabel,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  initial?: string
  submitLabel: string
  onSubmit: (name: string) => Promise<boolean>
}) {
  const { t } = useLocale()
  const [name, setName] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setName(initial)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">{t({ en: "Collection name", km: "ឈ្មោះបណ្តុំ" })}</DialogDescription>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!validCollectionName(name) || busy) return
            setBusy(true)
            const ok = await onSubmit(name.trim())
            setBusy(false)
            if (ok) onOpenChange(false)
          }}
        >
          <label className="sr-only" htmlFor="collection-name">
            {t({ en: "Collection name", km: "ឈ្មោះបណ្តុំ" })}
          </label>
          <Input
            id="collection-name"
            autoFocus
            value={name}
            maxLength={COLLECTION_NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder={t({ en: "e.g. Weekend trips", km: "ឧ. ដំណើរចុងសប្តាហ៍" })}
          />
          <DialogFooter>
            <Button type="button" variant="outline" className="press" onClick={() => onOpenChange(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button type="submit" className="press" disabled={!validCollectionName(name) || busy}>
              {busy && <Loader2 className="animate-spin" />} {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NewCollectionDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onCreated?: (c: CollectionResponse) => void
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  return (
    <NameDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t({ en: "New collection", km: "បណ្តុំថ្មី" })}
      submitLabel={t({ en: "Create", km: "បង្កើត" })}
      onSubmit={async (name) => {
        try {
          const c = await api.collections.create(name)
          void mutate<CollectionResponse[]>(accountKeys.collections, (l) => [...(l ?? []), c], { revalidate: false })
          onCreated?.(c)
          if (!onCreated) toast.success(t({ en: `“${c.name}” created`, km: `បានបង្កើត “${c.name}”` }))
          return true
        } catch (e) {
          toast.error(errorMessage(e, locale))
          return false
        }
      }}
    />
  )
}

/** /u/{me}/collections/{id} */
export function CollectionDetail({ id, username }: { id: string; username: string }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const me = useMaybeMe()
  const { mutate } = useSWRConfig()
  const [renameOpen, setRenameOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [removing, setRemoving] = useState<string[]>([])
  const collections = useApi(accountKeys.collections, () => api.collections.list())
  const list = useCursorList(accountKeys.collectionItems(id), (cursor) =>
    api.collections.items(id, { cursor, limit: 24 }),
  )
  const collection = collections.data?.find((c) => c.id === id)
  const entries = collectionEntries(list.items)
  const firstLoad = useEntrance(!list.isLoading && entries.length > 0, entries.length > 0)
  const back = `/u/${me?.username ?? username}/collections`

  const patchList = (fn: (l: CollectionResponse[]) => CollectionResponse[]) =>
    void mutate<CollectionResponse[]>(accountKeys.collections, (l) => (l ? fn(l) : l), { revalidate: false })

  async function removeItem(entry: (typeof entries)[number]) {
    const item = entry.type === "post" ? { postId: entry.id } : { reelId: entry.id }
    const before = list.items
    await optimistic({
      apply: () => {
        // collapse first, then drop from the list
        setRemoving((r) => [...r, entry.id])
        setTimeout(() => {
          list.update((items) => items.filter((it) => (it.post?.id ?? it.reel?.id) !== entry.id))
          patchList((l) => bumpCollection(l, id, -1))
        }, 220)
      },
      rollback: () => {
        setRemoving((r) => r.filter((x) => x !== entry.id))
        list.update(() => before)
        void mutate(accountKeys.collections)
      },
      request: () => api.collections.removeItem(id, item),
      failMessage: t({ en: "Couldn’t remove it", km: "មិនអាចដកចេញបានទេ" }),
      locale,
    })
  }

  // Nothing cached yet → the same full-page skeleton the app gate shows (no jump on hand-over)
  if (collections.isLoading && !collections.data && list.isLoading) return <CollectionSkeleton />

  return (
    <>
      <MobileHeader title={collection?.name ?? t({ en: "Collection", km: "បណ្តុំ" })} backHref={back} />
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-8">
        <header className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="press max-md:hidden" asChild>
            <Link href={back} aria-label={t({ en: "Back to collections", km: "ត្រឡប់ទៅបណ្តុំ" })}>
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            {collection ? (
              <>
                <h1 className="truncate text-h2">{collection.name}</h1>
                <p className="text-caption text-faint" lang={locale}>
                  {t({
                    en:
                      collection.itemCount > 0
                        ? `${collection.itemCount} saved · only you can see this`
                        : "Only you can see this",
                    km: collection.itemCount > 0 ? `បានរក្សាទុក ${collection.itemCount} · មានតែអ្នកឃើញ` : "មានតែអ្នកឃើញ",
                  })}
                </p>
              </>
            ) : collections.isLoading ? (
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-8 w-48 rounded-full" />
                <Skeleton className="h-4 w-56 rounded-full" />
              </div>
            ) : (
              <h1 className="text-h2">{t({ en: "Collection", km: "បណ្តុំ" })}</h1>
            )}
          </div>
          {collection && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="press"
                  aria-label={t({ en: "Collection options", km: "ជម្រើស" })}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" lang={locale}>
                <DropdownMenuItem onSelect={() => requestAnimationFrame(() => setRenameOpen(true))}>
                  <Pencil /> {t({ en: "Rename", km: "ប្តូរឈ្មោះ" })}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-danger focus:text-danger"
                  onSelect={() => requestAnimationFrame(() => setConfirmDelete(true))}
                >
                  <Trash2 /> {t({ en: "Delete collection", km: "លុបបណ្តុំ" })}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </header>

        {list.isLoading ? (
          <TileGridSkeleton count={6} />
        ) : list.error && entries.length === 0 ? (
          <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
        ) : entries.length === 0 ? (
          <EmptyState
            className="animate-fade-in"
            icon={<FolderOpen />}
            title={t({ en: "This collection is empty", km: "បណ្តុំនេះទទេ" })}
            description={t({
              en: "Add posts and clips from your Saved tab.",
              km: "បន្ថែមការបង្ហោះ និងក្លីបពីផ្ទាំង “បានរក្សាទុក”។",
            })}
            action={
              <Button asChild variant="outline" className="press">
                <Link href={`/u/${me?.username ?? username}/saved`}>
                  {t({ en: "Open Saved", km: "បើក “បានរក្សាទុក”" })}
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3">
              {entries.map((e, i) => {
                const action = (
                  <Button
                    variant="glass"
                    size="icon-sm"
                    className="press bg-black/45 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                    aria-label={t({ en: "Remove from collection", km: "ដកចេញពីបណ្តុំ" })}
                    onClick={() => void removeItem(e)}
                  >
                    <X />
                  </Button>
                )
                const style = staggerStyle(i, firstLoad)
                const leaving = removing.includes(e.id)
                return e.post ? (
                  <PostTile
                    key={e.id}
                    post={e.post}
                    style={style}
                    leaving={leaving}
                    onExpired={() => void list.refresh()}
                    action={action}
                  />
                ) : (
                  <ReelTile
                    key={e.id}
                    reel={e.reel!}
                    style={style}
                    leaving={leaving}
                    onExpired={() => void list.refresh()}
                    action={action}
                  />
                )
              })}
            </ul>
            <ListFooter list={list} skeleton={<TileRowSkeleton />} />
          </>
        )}
      </main>

      {collection && (
        <NameDialog
          open={renameOpen}
          onOpenChange={setRenameOpen}
          title={t({ en: "Rename collection", km: "ប្តូរឈ្មោះបណ្តុំ" })}
          initial={collection.name}
          submitLabel={t({ en: "Save", km: "រក្សាទុក" })}
          onSubmit={async (name) => {
            const old = collection.name
            patchList((l) => renameCollection(l, id, name))
            try {
              const res = await api.collections.rename(id, name)
              patchList((l) => renameCollection(l, id, res.name))
              return true
            } catch (e) {
              patchList((l) => renameCollection(l, id, old))
              toast.error(errorMessage(e, locale))
              return false
            }
          }}
        />
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent size="sm">
          <DialogTitle>{t({ en: "Delete this collection?", km: "លុបបណ្តុំនេះ?" })}</DialogTitle>
          <DialogDescription className="text-body-m text-muted-foreground">
            {t({
              en: "The posts and clips stay in your Saved tab.",
              km: "ការបង្ហោះ និងក្លីបនៅតែមាននៅក្នុង “បានរក្សាទុក”។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" className="press" onClick={() => setConfirmDelete(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button
              variant="destructive"
              className="press"
              disabled={deleting}
              onClick={async () => {
                setDeleting(true)
                try {
                  await api.collections.remove(id)
                  patchList((l) => l.filter((c) => c.id !== id))
                  toast(t({ en: "Collection deleted", km: "បានលុបបណ្តុំ" }))
                  router.push(back)
                } catch (e) {
                  toast.error(errorMessage(e, locale))
                  setDeleting(false)
                }
              }}
            >
              {deleting && <Loader2 className="animate-spin" />} {t({ en: "Delete", km: "លុប" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** /u/{me}/collections/saved — the default collection: everything bookmarked (GET /me/saved). */
export function SavedCollection({ username }: { username: string }) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const back = `/u/${me?.username ?? username}/collections`
  return (
    <>
      <MobileHeader title={t({ en: "Saved", km: "បានរក្សាទុក" })} backHref={back} />
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-8">
        <header className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="press max-md:hidden" asChild>
            <Link href={back} aria-label={t({ en: "Back to collections", km: "ត្រឡប់ទៅបណ្តុំ" })}>
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0 flex-1" lang={locale}>
            <h1 className="truncate text-h2">{t({ en: "Saved", km: "បានរក្សាទុក" })}</h1>
            <p className="text-caption text-faint">{t({ en: "Only you can see this", km: "មានតែអ្នកឃើញ" })}</p>
          </div>
        </header>
        <SavedGrid />
      </main>
    </>
  )
}
