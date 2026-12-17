import Link from "next/link"
import { Check, RefreshCw, WifiOff } from "lucide-react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"

/** Blue verified tick (Figma "Badge / Verified") */
export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Verified"
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-verified text-white",
        className,
      )}
    >
      <Check className="size-[11px]" strokeWidth={3} />
    </span>
  )
}

/** Red count badge used in navigation */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  if (!count) return null
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-badge px-1.5 text-label-s text-white",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  )
}

/** "Stories ……… Watch all" style header used in side panels */
export function PanelHeader({
  title,
  href,
  action = "See all",
  className,
  as: Tag = "h2",
}: {
  title: React.ReactNode
  href?: string
  action?: string
  className?: string
  as?: "h2" | "h3"
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <Tag className="text-title-l text-foreground">{title}</Tag>
      {href && (
        <Link href={href} className="rounded-sm text-label-m text-brand-text hover:underline">
          {action}
        </Link>
      )}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-brand-soft text-brand-text [&_svg]:size-9">
        {icon}
      </div>
      <h2 className="text-h3 text-foreground">{title}</h2>
      <p className="mt-2 max-w-sm text-body-m text-muted-foreground">{description}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = "You’re offline",
  description = "We couldn’t load this. Check your connection and try again — anything you wrote is saved.",
  onRetry,
  className,
  icon = <WifiOff />,
}: {
  title?: string
  description?: string
  onRetry?: () => void
  className?: string
  /** Defaults to the offline icon; pass a neutral one for other errors */
  icon?: React.ReactNode
}) {
  return (
    <EmptyState
      className={className}
      icon={icon}
      title={title}
      description={description}
      action={
        onRetry ? (
          <Button onClick={onRetry}>
            <RefreshCw /> Try again
          </Button>
        ) : undefined
      }
    />
  )
}

/** Card surface used everywhere (white, subtle border, 24px radius) */
export function Surface({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-[24px] border border-line bg-surface", className)} {...props} />
}
