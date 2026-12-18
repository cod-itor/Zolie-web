"use client"

import { memo, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { compactNumber, dayLabel, fullNumber, shortDate } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

export type ChartPoint = { date: string; value: number }

/** Round the top of the axis up to a clean number with 3–4 gridlines. */
function niceScale(max: number) {
  const steps = [50, 100, 200, 250, 500, 1_000, 2_000, 2_500, 5_000, 10_000, 20_000, 25_000, 50_000, 100_000]
  const step = steps.find((s) => Math.ceil(max / s) <= 4) ?? 250_000
  const top = Math.max(step, Math.ceil(max / step) * step)
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) }
}

/** Indexes that get an x-axis date label */
function labelIndexes(n: number) {
  const count = n <= 7 ? n : 5
  return [...new Set(Array.from({ length: count }, (_, j) => Math.round((j * (n - 1)) / Math.max(1, count - 1))))]
}

/**
 * One series per day (the card title names it, so no legend).
 * Area + 2px line, crosshair tooltip on hover/arrow keys (role="slider"), and a table view.
 * Loaded with next/dynamic from insights-view.tsx (kept out of the main bundle).
 */
export const ReachChart = memo(function ReachChart({
  data,
  title,
  unit,
  controls,
}: {
  data: ChartPoint[]
  /** e.g. "Accounts reached per day" */
  title: string
  /** e.g. "accounts reached" (used in the tooltip + screen-reader value) */
  unit: string
  /** Metric picker rendered next to the title */
  controls?: React.ReactNode
}) {
  const { t, locale } = useLocale()
  const id = useId()
  const [active, setActive] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const n = data.length
  const { top, ticks } = niceScale(Math.max(1, ...data.map((d) => d.value)))
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100)
  const y = (v: number) => (1 - v / top) * 100
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(3)},${y(d.value).toFixed(3)}`).join(" ")
  const area = `${line} L100,100 L0,100 Z`
  const last = data[n - 1]
  const current = active !== null ? data[active] : null

  // The plot's box is read once per pointer session (enter/down), never per move → no forced layout per frame
  const rectRef = useRef<{ left: number; width: number } | null>(null)
  function pick(clientX: number, el: HTMLElement) {
    if (!rectRef.current) {
      const r = el.getBoundingClientRect()
      rectRef.current = { left: r.left, width: r.width }
    }
    const { left, width } = rectRef.current
    const i = Math.min(n - 1, Math.max(0, Math.round(((clientX - left) / (width || 1)) * (n - 1))))
    // Only a new day re-renders (same index → no state change)
    setActive((prev) => (prev === i ? prev : i))
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3" lang={locale}>
        <h2 id={`${id}-title`} className="text-title-l text-foreground">
          {title}
        </h2>
        {/* wraps so the Table toggle drops below the tabs on phones (Khmer labels are wider) */}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {controls}
          <Button
            variant="ghost"
            size="sm"
            className="-mr-2 ml-auto press text-brand-text"
            aria-pressed={asTable}
            onClick={() => setAsTable((v) => !v)}
          >
            {asTable ? (
              t({ en: "Show chart", km: "បង្ហាញក្រាហ្វ" })
            ) : (
              <>
                <span className="sm:hidden">{t({ en: "Table", km: "តារាង" })}</span>
                <span className="hidden sm:inline">{t({ en: "View as table", km: "មើលជាតារាង" })}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {asTable ? (
        <div className="max-h-[236px] overflow-y-auto rounded-[14px] border border-line">
          <table className="w-full text-body-m">
            <thead className="sticky top-0 bg-subtle text-left text-label-m text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">
                  {t({ en: "Day", km: "ថ្ងៃ" })}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold capitalize">
                  {unit}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="px-3 py-2 text-foreground">{dayLabel(d.date, locale)}</td>
                  <td className="px-3 py-2 text-right text-foreground tabular-nums">{fullNumber(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid h-[200px] grid-cols-[auto_1fr] grid-rows-[1fr_auto] md:h-[220px]">
          {/* y-axis */}
          <div className="relative w-9 pr-2" aria-hidden="true">
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute right-2 -translate-y-1/2 text-caption text-faint tabular-nums"
                style={{ top: `${y(t)}%` }}
              >
                {compactNumber(t)}
              </span>
            ))}
          </div>

          {/* plot */}
          <div
            // A slider over the days: arrow keys read each day, screen readers hear the value
            role="slider"
            tabIndex={0}
            aria-label={`${title}, ${shortDate(data[0].date, locale)} – ${shortDate(last.date, locale)}`}
            aria-valuemin={0}
            aria-valuemax={n - 1}
            aria-valuenow={active ?? n - 1}
            aria-valuetext={`${dayLabel(data[active ?? n - 1].date, locale)}: ${fullNumber(data[active ?? n - 1].value)} ${unit}`}
            className="relative cursor-crosshair touch-pan-y rounded-[6px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring/50"
            onPointerEnter={() => (rectRef.current = null)}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
            onPointerDown={(e) => {
              rectRef.current = null
              pick(e.clientX, e.currentTarget)
            }}
            onPointerLeave={() => {
              rectRef.current = null
              setActive(null)
            }}
            onFocus={() => setActive(n - 1)}
            onBlur={() => setActive(null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? n - 1) - 1))
              else if (e.key === "ArrowRight") setActive((i) => Math.min(n - 1, (i ?? n - 1) + 1))
              else if (e.key === "Home") setActive(0)
              else if (e.key === "End") setActive(n - 1)
              else if (e.key === "Escape") setActive(null)
              else return
              e.preventDefault()
            }}
          >
            {/* gridlines */}
            {ticks.map((t) => (
              <span
                key={t}
                aria-hidden="true"
                className={cn("absolute inset-x-0 h-px", t === 0 ? "bg-line-default" : "bg-line")}
                style={{ top: `${y(t)}%` }}
              />
            ))}
            <svg
              key={`${title}-${n}`}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full animate-fade-in overflow-visible"
              aria-hidden="true"
            >
              <path d={area} fill="var(--zo-brand-primary)" fillOpacity={0.1} />
              <path
                d={line}
                fill="none"
                stroke="var(--zo-brand-primary)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {/* latest point */}
            <Dot left={x(n - 1)} top={y(last.value)} />

            {current && active !== null && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-line-strong"
                  style={{ left: `${x(active)}%` }}
                />
                <Dot left={x(active)} top={y(current.value)} />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 rounded-[12px] border border-line bg-popover px-3 py-2 shadow-md"
                  style={{
                    left: `${x(active)}%`,
                    // Sit above the point, or below it when the point is near the top
                    top: `${y(current.value)}%`,
                    transform: `translate(${x(active) < 18 ? "10px" : x(active) > 82 ? "calc(-100% - 10px)" : "-50%"}, ${
                      y(current.value) < 45 ? "14px" : "calc(-100% - 14px)"
                    })`,
                  }}
                >
                  <p className="text-title-s whitespace-nowrap text-foreground tabular-nums">
                    {fullNumber(current.value)}
                  </p>
                  <p className="flex items-center gap-1.5 text-caption whitespace-nowrap text-muted-foreground">
                    <span className="h-0.5 w-3 rounded-full bg-brand" />
                    {dayLabel(current.date, locale)}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* x-axis */}
          <div />
          <div className="relative mt-2 h-5" aria-hidden="true">
            {labelIndexes(n).map((i, j, all) => (
              <span
                key={i}
                className={cn(
                  "absolute top-0 text-caption whitespace-nowrap text-faint",
                  j === 0 ? "" : j === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
                )}
                style={{ left: `${x(i)}%` }}
              >
                {shortDate(data[i].date, locale)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
})

function Dot({ left, top }: { left: number; top: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-surface"
      style={{ left: `${left}%`, top: `${top}%` }}
    />
  )
}
