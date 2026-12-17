import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { getAdminAccounts } from "@/lib/api"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Accounts" }

async function AccountList() {
  const accounts = await getAdminAccounts()
  return (
    <ul className="overflow-hidden rounded-[20px] border border-line bg-surface">
      {accounts.map((a) => {
        const open = a.reports.filter((r) => r.status === "pending").length
        return (
          <li key={a.id} className="border-b border-line last:border-b-0">
            <Link
              href={`/admin/accounts/${a.id}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors outline-none hover:bg-subtle focus-visible:bg-hover"
            >
              <UserAvatar src={a.user.avatarUrl} alt="" size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-title-s text-foreground">@{a.user.username}</p>
                <p className="truncate text-caption text-muted-foreground">
                  {a.user.displayName} · {a.reports.length} report{a.reports.length === 1 ? "" : "s"}
                  {open > 0 && ` · ${open} open`}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-label-s",
                  a.status === "SUSPENDED"
                    ? "bg-warning-soft text-warning"
                    : a.status === "BANNED"
                      ? "bg-danger-soft text-danger"
                      : "bg-subtle text-muted-foreground",
                )}
              >
                {a.status.toLowerCase()}
              </span>
              <ChevronRight className="size-4 text-faint" aria-hidden="true" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default function AccountsPage() {
  return (
    <main className="max-w-[880px] px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <h1 className="text-h1 text-foreground">Accounts</h1>
      <p className="mb-5 text-body-m text-muted-foreground">Accounts with reports this week</p>
      <Suspense fallback={<Skeleton className="h-[420px] rounded-[20px]" />}>
        <AccountList />
      </Suspense>
    </main>
  )
}
