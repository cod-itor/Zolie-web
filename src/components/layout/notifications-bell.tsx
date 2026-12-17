"use client"

/**
 * Top-right notifications bell (tablet + desktop): live unread badge (99+ cap, pops when it changes),
 * opens the notifications dropdown (components/notifications/notifications-dropdown.tsx) in a popover.
 * Phones use the bell in the mobile header, which links to /notifications.
 */
import { useState } from "react"
import dynamic from "next/dynamic"
import { Bell } from "lucide-react"
import { cn } from "@/lib/utils"

import { CountBadge } from "@/components/shared/bits"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

import { useNavBadges } from "./use-nav-badges"

// The panel (list, tabs, live inserts) loads on first open only
const NotificationsDropdownPanel = dynamic(
  () => import("@/components/notifications/notifications-dropdown").then((m) => m.NotificationsDropdownPanel),
  {
    loading: () => (
      <div className="flex flex-col gap-3 p-4" aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-3.5 flex-1 rounded-full" />
          </div>
        ))}
      </div>
    ),
  },
)

export function NotificationsBell() {
  const { status } = useSession()
  const { t } = useLocale()
  const { notifications } = useNavBadges()
  const [open, setOpen] = useState(false)
  if (status !== "ready") return null
  const label = notifications
    ? t({ en: `Notifications, ${notifications} unread`, km: `ការជូនដំណឹង ${notifications} មិនទាន់អាន` })
    : t({ en: "Notifications", km: "ការជូនដំណឹង" })

  return (
    <div className="fixed top-3 right-4 z-40 hidden md:block">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              "relative flex size-11 press items-center justify-center rounded-full border border-line bg-surface/90 text-foreground shadow-sm backdrop-blur-md outline-none",
              "transition-colors duration-micro hover:bg-subtle focus-visible:shadow-focus",
              open && "border-primary/40 bg-brand-soft text-on-soft",
            )}
          >
            <Bell className="size-[22px]" strokeWidth={1.9} />
            {notifications > 0 && (
              <span className="absolute -top-1 -right-1">
                {/* key → the badge pops whenever the count changes */}
                <CountBadge
                  key={notifications}
                  count={notifications}
                  className="h-5 min-w-5 animate-pop border-2 border-surface px-1 text-[11px]"
                />
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="w-[min(400px,calc(100vw-2rem))] overflow-hidden p-0"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <NotificationsDropdownPanel onNavigate={() => setOpen(false)} />
        </PopoverContent>
      </Popover>
    </div>
  )
}
