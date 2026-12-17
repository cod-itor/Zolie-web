"use client"

/**
 * Share sheet (Figma: Share sheet). Real actions only: copy link, Telegram, Facebook, X and the
 * device share sheet. `onShared` runs once per completed share so the owner can record it
 * (posts: POST /posts/{id}/shares, Clips: POST /reels/{id}/shares).
 */
import { useState } from "react"
import { Check, Ellipsis, Link as LinkIcon, Send } from "lucide-react"
import { toast } from "sonner"

import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useLocale } from "@/lib/i18n/locale"

function absolute(url: string) {
  if (/^https?:\/\//.test(url)) return url
  return typeof window === "undefined" ? url : `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`
}

const Facebook = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="currentColor">
    <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
  </svg>
)
const XLogo = () => (
  <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true" fill="currentColor">
    <path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
  </svg>
)

export function ShareDialog({
  children,
  url,
  title,
  onShared,
  disabled = false,
}: {
  children: React.ReactNode
  /** Path ("/post/123") or absolute URL */
  url: string
  /** Whose content this is (used in the description and share text) */
  title: string
  onShared?: () => void
  /** Render only the trigger (static showcases) */
  disabled?: boolean
}) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  function done() {
    onShared?.()
    setOpen(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(absolute(url))
      setCopied(true)
      toast.success(t({ en: "Link copied", km: "បានចម្លងតំណ" }))
      setTimeout(() => {
        setCopied(false)
        done()
      }, 450)
    } catch {
      toast.error(t({ en: "Couldn’t copy the link", km: "មិនអាចចម្លងតំណបានទេ" }))
    }
  }

  function openExternal(href: string) {
    window.open(href, "_blank", "noopener,noreferrer")
    done()
  }

  const link = encodeURIComponent(absolute(url))
  const text = encodeURIComponent(`${title} on Zolie`)
  const canNativeShare = typeof navigator !== "undefined" && "share" in navigator

  const actions = [
    {
      id: "copy",
      label: copied ? t({ en: "Copied", km: "បានចម្លង" }) : t({ en: "Copy link", km: "ចម្លងតំណ" }),
      icon: copied ? <Check className="size-5 animate-pop" /> : <LinkIcon className="size-5" />,
      run: copy,
    },
    {
      id: "telegram",
      label: "Telegram",
      icon: <Send className="size-5" />,
      run: () => openExternal(`https://t.me/share/url?url=${link}&text=${text}`),
    },
    {
      id: "facebook",
      label: "Facebook",
      icon: <Facebook />,
      run: () => openExternal(`https://www.facebook.com/sharer/sharer.php?u=${link}`),
    },
    {
      id: "x",
      label: "X",
      icon: <XLogo />,
      run: () => openExternal(`https://x.com/intent/post?url=${link}&text=${text}`),
    },
    ...(canNativeShare
      ? [
          {
            id: "more",
            label: t({ en: "More", km: "ច្រើនទៀត" }),
            icon: <Ellipsis className="size-5" />,
            run: async () => {
              try {
                await navigator.share({ url: absolute(url), title: `${title} on Zolie` })
                done()
              } catch {
                // Cancelled: nothing to record
              }
            },
          },
        ]
      : []),
  ]

  if (disabled) return <>{children}</>

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="gap-0 p-0 sm:max-w-[452px]">
        <div className="border-b border-line px-6 py-5">
          <DialogTitle lang={locale} className="text-title-l">
            {t({ en: "Share", km: "ចែករំលែក" })}
          </DialogTitle>
          <DialogDescription lang={locale} className="mt-1 text-body-s text-muted-foreground">
            {t({ en: `Share ${title}’s post with friends.`, km: `ចែករំលែកការបង្ហោះរបស់ ${title} ជាមួយមិត្តភក្តិ។` })}
          </DialogDescription>
        </div>
        <div className="flex flex-col gap-4 p-6">
          <div className="flex h-11 items-center gap-2 rounded-full border border-line bg-subtle pr-1.5 pl-4">
            <span className="min-w-0 flex-1 truncate text-body-s text-muted-foreground">{absolute(url)}</span>
            <button
              type="button"
              onClick={copy}
              className="h-8 shrink-0 press rounded-full bg-primary px-3 text-label-m text-white outline-none focus-visible:shadow-focus"
            >
              {copied ? t({ en: "Copied", km: "បានចម្លង" }) : t({ en: "Copy", km: "ចម្លង" })}
            </button>
          </div>
          {/* auto-fit: one row of 5 on desktop, wraps on phones instead of truncating "Telegram" / "Facebook" */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(68px,1fr))] gap-2">
            {actions.map((a, i) => (
              <button
                key={a.id}
                type="button"
                onClick={a.run}
                style={{ "--i": i } as React.CSSProperties}
                className="flex press animate-enter flex-col items-center gap-1.5 rounded-[14px] bg-subtle px-1 py-3 text-caption text-foreground transition-colors outline-none stagger hover:bg-pressed focus-visible:shadow-focus"
              >
                {a.icon}
                <span lang={locale} className="w-full truncate text-center">
                  {a.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
