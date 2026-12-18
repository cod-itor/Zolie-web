"use client"

/**
 * Tab row with a sliding indicator (220ms ease-out; instant under reduced motion). Tab boxes are measured
 * once and cached, so a switch does no layout read; the underline moves with transform only.
 *
 *   <SegmentedTabs
 *     ariaLabel="Feed"
 *     value={tab}
 *     onChange={setTab}
 *     items={[{ id: "for_you", label: t({ en: "For you", km: "សម្រាប់អ្នក" }) }, …]}
 *   />
 *
 * variant "pill" = filled pill that slides (feed tabs, filters) · "underline" = 2px bar (profile tabs).
 * Keyboard: ←/→/Home/End move between tabs (roving tabindex), Enter/Space not needed (selection follows focus).
 * Pass `controls` (id of the tabpanel) for aria-controls when there is a single panel.
 */
import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export interface SegmentedItem<T extends string> {
  id: T
  label: React.ReactNode
  /** Small count or dot after the label */
  badge?: React.ReactNode
  lang?: string
}

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  variant = "pill",
  className,
  controls,
  stretch = false,
}: {
  items: SegmentedItem<T>[]
  value: T
  onChange: (id: T) => void
  ariaLabel: string
  variant?: "pill" | "underline"
  className?: string
  controls?: string
  /** Tabs share the full width equally */
  stretch?: boolean
}) {
  const listRef = useRef<HTMLDivElement>(null)
  // Every tab's box, measured once (and again when the row or a label resizes) — switching tabs only reads
  // this cache, so the click frame does no layout read.
  const [boxes, setBoxes] = useState<Record<string, { x: number; w: number }>>({})
  const idsKey = items.map((i) => i.id).join("|")

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const next: Record<string, { x: number; w: number }> = {}
      list.querySelectorAll<HTMLElement>("[data-tab-id]").forEach((el) => {
        next[el.dataset.tabId!] = { x: el.offsetLeft, w: el.offsetWidth }
      })
      setBoxes(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(list)
    list.querySelectorAll<HTMLElement>("[data-tab-id]").forEach((el) => ro.observe(el))
    return () => ro.disconnect()
  }, [idsKey])
  const box = boxes[value] ?? null

  const move = (from: number, delta: number | "first" | "last") => {
    const i = delta === "first" ? 0 : delta === "last" ? items.length - 1 : (from + delta + items.length) % items.length
    onChange(items[i].id)
    listRef.current?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(items[i].id)}"]`)?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative isolate flex items-center",
        variant === "pill" ? "gap-1.5" : "gap-1 border-b border-line",
        stretch && "w-full",
        className,
      )}
    >
      {box && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0 -z-10 duration-standard ease-enter",
            // pill: the rounded ends must not squash, so it sizes by width (one absolutely placed box — cheap);
            // underline: a 2px bar, so it slides AND stretches with transform only (composited)
            variant === "pill"
              ? "top-0 h-9 rounded-full bg-primary transition-[transform,width]"
              : "-bottom-px h-0.5 w-[100px] origin-left rounded-full bg-primary transition-transform",
          )}
          style={
            variant === "pill"
              ? { width: box.w, transform: `translateX(${box.x}px)` }
              : { transform: `translateX(${box.x}px) scaleX(${box.w / 100})` }
          }
        />
      )}
      {items.map((it, i) => {
        const active = it.id === value
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            data-tab-id={it.id}
            aria-selected={active}
            aria-controls={controls}
            tabIndex={active ? 0 : -1}
            lang={it.lang}
            onClick={() => onChange(it.id)}
            onKeyDown={(e) => {
              const step: Record<string, number | "first" | "last"> = {
                ArrowRight: 1,
                ArrowLeft: -1,
                Home: "first",
                End: "last",
              }
              if (!(e.key in step)) return
              e.preventDefault()
              move(i, step[e.key])
            }}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1.5 text-label-m whitespace-nowrap transition-colors duration-micro outline-none focus-visible:shadow-focus",
              variant === "pill" ? "h-9 rounded-full px-4" : "h-11 rounded-t-md px-3",
              stretch && "flex-1",
              active
                ? variant === "pill"
                  ? "text-primary-foreground"
                  : "text-foreground"
                : "text-muted-foreground hover:text-foreground",
              // before the first measurement, show a static active state so nothing flashes
              active && !box && (variant === "pill" ? "bg-primary" : "shadow-[inset_0_-2px_0_var(--color-primary)]"),
            )}
          >
            {it.label}
            {it.badge}
          </button>
        )
      })}
    </div>
  )
}
