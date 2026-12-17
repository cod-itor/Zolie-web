import Link from "next/link"
import { ArrowLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

export function SettingsPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <header className="mb-4 flex items-center gap-2">
        <Link
          href="/settings"
          aria-label="Back to settings"
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle md:hidden"
        >
          <ArrowLeft className="size-6" />
        </Link>
        <h1 className="text-h2">{title}</h1>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  )
}

export function SettingsCard({
  title,
  description,
  children,
  className,
}: {
  title?: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-[24px] border border-line bg-surface p-5", className)}>
      {title && <h2 className="text-title-m">{title}</h2>}
      {description && <p className="text-caption text-faint">{description}</p>}
      <div className={cn("flex flex-col", title && "mt-3")}>{children}</div>
    </section>
  )
}

export function RowIcon({ icon }: { icon: React.ReactNode }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-subtle text-foreground [&_svg]:size-[18px]">
      {icon}
    </span>
  )
}

export function LinkRow({
  icon,
  title,
  description,
  value,
  href,
  danger,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  value?: string
  href: string
  danger?: boolean
}) {
  return (
    <Link
      href={href}
      className="-mx-2 flex items-center gap-3 rounded-[14px] px-2 py-2.5 outline-none hover:bg-hover focus-visible:shadow-focus"
    >
      {icon && <RowIcon icon={icon} />}
      <span className="min-w-0 flex-1">
        <span className={cn("block text-title-s", danger && "text-danger")}>{title}</span>
        {description && <span className="block text-caption text-faint">{description}</span>}
      </span>
      {value && <span className="text-body-s text-muted-foreground">{value}</span>}
      <ChevronRight className="size-5 text-muted-foreground" />
    </Link>
  )
}
