import Image from "next/image"
import Link from "next/link"
import { ArrowDown, ArrowUp, Eye, UserPlus, Users } from "lucide-react"

import { compactNumber, fullNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { InsightsMetric, InsightsRange, InsightsResponse } from "@/types/api"

import { ReachChart } from "./reach-chart"

export const RANGES: InsightsRange[] = [7, 14, 28, 90]

/** 7 / 14 / 28 / 90 days — plain links so the range lives in the URL (shareable, back button works) */
export function RangeTabs({ value, className }: { value: InsightsRange; className?: string }) {
  return (
    <nav aria-label="Date range" className={cn("flex w-fit gap-1 rounded-full bg-subtle p-1", className)}>
      {RANGES.map((r) => (
        <Link
          key={r}
          href={r === 14 ? "/insights" : `/insights?range=${r}`}
          scroll={false}
          aria-current={r === value ? "page" : undefined}
          className={cn(
            "flex h-9 items-center rounded-full px-3.5 text-label-l whitespace-nowrap transition-colors outline-none focus-visible:shadow-focus",
            r === value ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {r} days
        </Link>
      ))}
    </nav>
  )
}

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts = values
    .map(
      (v, i) =>
        `${((i / (values.length - 1)) * 100).toFixed(2)},${(28 - ((v - min) / (max - min || 1)) * 24).toFixed(2)}`,
    )
    .join(" ")
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn("overflow-visible", className)}
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke="var(--zo-brand-primary)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Change({ pct, range }: { pct: number; range: InsightsRange }) {
  const up = pct >= 0
  return (
    <p className="mt-1.5 flex items-center gap-2 text-caption text-muted-foreground">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-label-s",
          up ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
        )}
      >
        {up ? <ArrowUp className="size-3" aria-hidden="true" /> : <ArrowDown className="size-3" aria-hidden="true" />}
        <span className="sr-only">{up ? "Up" : "Down"}</span>
        {Math.abs(pct)}%
      </span>
      vs previous {range} days
    </p>
  )
}

function StatCard({
  label,
  icon,
  metric,
  range,
  prefix = "",
}: {
  label: string
  icon: React.ReactNode
  metric: InsightsMetric
  range: InsightsRange
  prefix?: string
}) {
  return (
    <div className="rounded-[24px] border border-line bg-surface p-4 md:p-5">
      <div className="flex items-center justify-between text-body-m text-muted-foreground [&_svg]:size-[18px]">
        <h2>{label}</h2>
        {icon}
      </div>
      <div className="mt-1 flex items-end justify-between gap-4 lg:flex-col lg:items-stretch">
        <div>
          <p className="text-[32px]/10 font-bold tracking-tight text-foreground tabular-nums">
            {prefix}
            {fullNumber(metric.value)}
          </p>
          <Change pct={metric.change} range={range} />
        </div>
        <Sparkline values={metric.spark} className="mb-1 h-8 w-28 shrink-0 md:w-40 lg:mb-0 lg:w-[168px]" />
      </div>
    </div>
  )
}

export function InsightsView({ data }: { data: InsightsResponse }) {
  const range = data.rangeDays
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
        <StatCard label="Accounts reached" icon={<Users />} metric={data.accountsReached} range={range} />
        <StatCard label="Profile visits" icon={<Eye />} metric={data.profileVisits} range={range} />
        <StatCard label="New followers" icon={<UserPlus />} metric={data.newFollowers} range={range} prefix="+" />
      </div>

      <ReachChart data={data.daily} />

      <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
        <section
          aria-labelledby="top-posts"
          className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
        >
          <h2 id="top-posts" className="mb-3 text-title-l text-foreground">
            Top posts
          </h2>
          <ol className="-mx-2 flex flex-col">
            {data.topPosts.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/post/${p.id}`}
                  className="flex items-center gap-3 rounded-[14px] p-2 transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <Image
                    src={p.thumbUrl}
                    alt=""
                    width={56}
                    height={56}
                    className="size-12 shrink-0 rounded-[10px] object-cover md:size-14"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-title-s text-foreground">{p.title}</p>
                    <p className="truncate text-caption text-muted-foreground">
                      {p.type} · {compactNumber(p.reactions)} reactions · {fullNumber(p.comments)} comments
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-title-s text-foreground tabular-nums">{fullNumber(p.reached)}</p>
                    <p className="text-caption text-faint">reached</p>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="viewer-places"
          className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
        >
          <h2 id="viewer-places" className="mb-3 text-title-l text-foreground">
            Where viewers are
          </h2>
          <ul className="flex flex-col gap-3">
            {data.viewerLocations.map((l) => (
              <li key={l.place}>
                <div className="flex items-center justify-between text-body-m text-foreground">
                  <span>{l.place}</span>
                  <span className="tabular-nums">{l.percent}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                  <div
                    className={cn("h-full rounded-full", l.place === "Other" ? "bg-line-strong" : "bg-brand")}
                    style={{ width: `${l.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
