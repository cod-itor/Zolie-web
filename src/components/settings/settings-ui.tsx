"use client"

import Link from "next/link"
import { ArrowLeft, ChevronRight } from "lucide-react"

import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

type Text = string | Copy
const useText = () => {
  const { t } = useLocale()
  return (x: Text | undefined) => (x === undefined ? undefined : typeof x === "string" ? x : t(x))
}

export function SettingsPage({
  title,
  children,
  backHref = "/settings",
}: {
  title: Text
  children: React.ReactNode
  backHref?: string
}) {
  const { t, locale } = useLocale()
  const text = useText()
  return (
    <main className="min-w-0 flex-1 animate-fade-in" lang={locale}>
      <header className="mb-4 flex items-center gap-2">
        <Link
          href={backHref}
          aria-label={t({ en: "Back", km: "ត្រឡប់" })}
          className={cn(
            "flex size-10 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:shadow-focus",
            backHref === "/settings" && "md:hidden",
          )}
        >
          <ArrowLeft className="size-6" />
        </Link>
        <h1 className="text-h2">{text(title)}</h1>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </main>
  )
}

export function SettingsCard({
  title,
  description,
  children,
  className,
  id,
}: {
  title?: Text
  description?: Text
  children: React.ReactNode
  className?: string
  id?: string
}) {
  const text = useText()
  return (
    <section id={id} className={cn("scroll-mt-24 rounded-[24px] border border-line bg-surface p-5", className)}>
      {title && <h2 className="text-title-m">{text(title)}</h2>}
      {description && <p className="text-caption text-faint">{text(description)}</p>}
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
  title: Text
  description?: Text
  value?: Text
  href: string
  danger?: boolean
}) {
  const text = useText()
  return (
    <Link
      href={href}
      className="-mx-2 flex items-center gap-3 rounded-[14px] px-2 py-2.5 transition-colors duration-micro outline-none hover:bg-hover focus-visible:shadow-focus"
    >
      {icon && <RowIcon icon={icon} />}
      <span className="min-w-0 flex-1">
        <span className={cn("block text-title-s", danger && "text-danger")}>{text(title)}</span>
        {description && <span className="block text-caption text-faint">{text(description)}</span>}
      </span>
      {value && <span className="max-w-[45%] truncate text-body-s text-muted-foreground">{text(value)}</span>}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  )
}

/** Non-link row with a value on the right (read-only facts). */
export function InfoRow({ icon, title, value }: { icon?: React.ReactNode; title: Text; value: Text }) {
  const text = useText()
  return (
    <div className="flex items-center gap-3 py-2.5">
      {icon && <RowIcon icon={icon} />}
      <span className="min-w-0 flex-1 text-title-s">{text(title)}</span>
      <span className="max-w-[55%] truncate text-body-s text-muted-foreground">{text(value)}</span>
    </div>
  )
}
