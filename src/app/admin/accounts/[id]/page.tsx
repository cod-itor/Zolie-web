import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AccountReview } from "@/components/admin/account-review"
import { Skeleton } from "@/components/ui/skeleton"
import { getAdminAccount } from "@/lib/api"

export async function generateMetadata({ params }: PageProps<"/admin/accounts/[id]">): Promise<Metadata> {
  const { id } = await params
  return { title: `@${decodeURIComponent(id)}` }
}

async function Account({ params }: { params: PageProps<"/admin/accounts/[id]">["params"] }) {
  const { id } = await params
  const account = await getAdminAccount(decodeURIComponent(id))
  if (!account) notFound()
  return <AccountReview account={account} />
}

export default function AccountPage({ params }: PageProps<"/admin/accounts/[id]">) {
  return (
    <main>
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading account" className="px-4 pt-5 md:px-8 md:pt-7">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-4 h-[124px] rounded-[24px]" />
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
              <Skeleton className="h-[260px] rounded-[24px]" />
              <Skeleton className="h-[200px] rounded-[24px]" />
            </div>
          </div>
        }
      >
        <Account params={params} />
      </Suspense>
    </main>
  )
}
