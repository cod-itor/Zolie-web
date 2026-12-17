"use client"

import { useState } from "react"
import Image from "next/image"
import { Check, Download, Ellipsis, Link as LinkIcon, Plus, Search, Send } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { av } from "@/mocks/users"

const TARGETS = [
  { id: "sophea", name: "Sophea", img: av("sophea") },
  { id: "kampot", name: "Kampot trip", img: av("visal") },
  { id: "malis", name: "Malis", img: av("malis") },
  { id: "chanthy", name: "Chanthy", img: av("chanthy") },
  { id: "dara", name: "Dara", img: av("dara") },
  { id: "bopha", name: "Bopha", img: av("bopha") },
  { id: "nary", name: "Nary", img: av("nary") },
  { id: "family", name: "Family 🏠", img: av("sreypich") },
]

/** Share post sheet (Figma: Share sheet). */
export function ShareDialog({ children, url, title }: { children: React.ReactNode; url: string; title: string }) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [query, setQuery] = useState("")
  const [note, setNote] = useState("")
  const list = TARGETS.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) {
          setPicked([])
          setQuery("")
          setNote("")
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="gap-0 p-0 sm:max-w-[452px]">
        <div className="border-b border-line px-6 py-5">
          <DialogTitle className="text-title-l">Share post</DialogTitle>
          <DialogDescription className="sr-only">Send {title}’s post to friends or copy the link</DialogDescription>
        </div>
        <div className="flex flex-col gap-4 p-6">
          <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-ring focus-within:shadow-focus">
            <Search className="size-5 text-muted-foreground" />
            <span className="sr-only">Send to</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Send to…"
              className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
            />
          </label>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
            {list.map((t) => {
              const on = picked.includes(t.id)
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(t.id)}
                    className="flex w-full flex-col items-center gap-1.5 rounded-[14px] p-1 outline-none focus-visible:shadow-focus"
                  >
                    <span className="relative">
                      <span
                        className={cn(
                          "relative block size-[60px] overflow-hidden rounded-full",
                          on && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
                        )}
                      >
                        <Image src={t.img} alt="" fill sizes="120px" className="object-cover" />
                      </span>
                      {on && (
                        <span className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="w-full truncate text-center text-caption text-foreground">{t.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="grid grid-cols-4 gap-2">
            {[
              {
                label: "Copy link",
                icon: LinkIcon,
                run: () => {
                  void navigator.clipboard?.writeText(`${location.origin}${url}`)
                  toast.success("Link copied")
                },
              },
              { label: "Add to story", icon: Plus, run: () => toast.success("Added to your story") },
              { label: "Save image", icon: Download, run: () => toast("Saved to your device") },
              {
                label: "More",
                icon: Ellipsis,
                run: () => {
                  if (navigator.share) void navigator.share({ url: `${location.origin}${url}` }).catch(() => {})
                },
              },
            ].map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.run}
                className="flex flex-col items-center gap-1.5 rounded-[14px] bg-subtle px-1 py-3 text-caption text-foreground transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus"
              >
                <a.icon className="size-5" />
                {a.label}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2 pt-1"
            onSubmit={(e) => {
              e.preventDefault()
              toast.success(`Sent to ${picked.length} ${picked.length === 1 ? "chat" : "chats"}`)
              setOpen(false)
            }}
          >
            <label className="sr-only" htmlFor="share-note">
              Write a message
            </label>
            <input
              id="share-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write a message…"
              className="h-11 min-w-0 flex-1 rounded-full bg-subtle px-4 text-body-m outline-none placeholder:text-faint focus-visible:shadow-focus"
            />
            <Button type="submit" className="h-11" disabled={picked.length === 0}>
              <Send /> Send{picked.length ? ` (${picked.length})` : ""}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
