"use client"

import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { compactNumber, eventDateParts, fullNumber, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"

type Point = { date: string; reached: number }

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
 * "Accounts reached per day" — one series, so no legend: the card title names it.
 * Area + 2px line, crosshair tooltip on hover/arrow keys, and a table view.
 */
export function ReachChart({ data }: { data: Point[] }) {
  const id = useId()
  const [active, setActive] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const n = data.length
  const { top, ticks } = niceScale(Math.max(...data.map((d) => d.reached)))
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100)
  const y = (v: number) => (1 - v / top) * 100
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(3)},${y(d.reached).toFixed(3)}`).join(" ")
  const area = `${line} L100,100 L0,100 Z`
  const last = data[n - 1]
  const current = active !== null ? data[active] : null

  function pick(clientX: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    const i = Math.round(((clientX - rect.left) / rect.width) * (n - 1))
    setActive(Math.min(n - 1, Math.max(0, i)))
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-title-l text-foreground">
          Accounts reached per day
        </h2>
        <Button
          variant="ghost"
          size="sm"
          className="-mr-2 text-brand-text"
          aria-pressed={asTable}
          onClick={() => setAsTable((v) => !v)}
        >
          {asTable ? (
            "Show chart"
          ) : (
            <>
              <span className="sm:hidden">Table</span>
              <span className="hidden sm:inline">View as table</span>
            </>
          )}
        </Button>
      </div>

      {asTable ? (
        <div className="max-h-[236px] overflow-y-auto rounded-[14px] border border-line">
          <table className="w-full text-body-m">
            <thead className="sticky top-0 bg-subtle text-left text-label-m text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Day
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  Accounts reached
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="px-3 py-2 text-foreground">{eventDateParts(d.date).label}</td>
                  <td className="px-3 py-2 text-right text-foreground tabular-nums">{fullNumber(d.reached)}</td>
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
            aria-label={`Accounts reached per day, ${shortDate(data[0].date)} to ${shortDate(last.date)}`}
            aria-valuemin={0}
            aria-valuemax={n - 1}
            aria-valuenow={active ?? n - 1}
            aria-valuetext={`${eventDateParts(data[active ?? n - 1].date).label}: ${fullNumber(data[active ?? n - 1].reached)} accounts reached`}
            className="relative cursor-crosshair touch-pan-y rounded-[6px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring/50"
            onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
            onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
            onPointerLeave={() => setActive(null)}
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
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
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
            <Dot left={x(n - 1)} top={y(last.reached)} />

            {current && active !== null && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-line-strong"
                  style={{ left: `${x(active)}%` }}
                />
                <Dot left={x(active)} top={y(current.reached)} />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 rounded-[12px] border border-line bg-popover px-3 py-2 shadow-md"
                  style={{
                    left: `${x(active)}%`,
                    // Sit above the point, or below it when the point is near the top
                    top: `${y(current.reached)}%`,
                    transform: `translate(${x(active) < 18 ? "10px" : x(active) > 82 ? "calc(-100% - 10px)" : "-50%"}, ${
                      y(current.reached) < 45 ? "14px" : "calc(-100% - 14px)"
                    })`,
                  }}
                >
                  <p className="text-title-s whitespace-nowrap text-foreground tabular-nums">
                    {fullNumber(current.reached)}
                  </p>
                  <p className="flex items-center gap-1.5 text-caption whitespace-nowrap text-muted-foreground">
                    <span className="h-0.5 w-3 rounded-full bg-brand" />
                    {eventDateParts(current.date).label}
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
                {shortDate(data[i].date)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function Dot({ left, top }: { left: number; top: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-surface"
      style={{ left: `${left}%`, top: `${top}%` }}
    />
  )
}
