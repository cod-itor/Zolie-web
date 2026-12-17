"use client"

/**
 * Page skeleton for the current route, shown by the app gate while the session is restoring (hard reload,
 * first visit): the shell is already there, so the centre column shows the page's own loading shape
 * instead of a blank area or a generic block.
 *
 * Each area exports its full-page skeletons from components/<area>/page-skeletons.tsx and uses the same
 * components for its own first load, so the hand-over from the gate to the page is a swap of identical
 * placeholders, not a layout jump. Those files use no data, session or params (safe before sign-in).
 */
import {
  ClipsSkeleton,
  CreateStorySkeleton,
  SoundSkeleton,
  StoryViewerSkeleton,
  UploadClipSkeleton,
} from "@/components/clips/page-skeletons"
import {
  EventDetailSkeleton,
  EventFormSkeleton,
  EventsSkeleton,
  SnehLikesSkeleton,
  SnehMatchesSkeleton,
  SnehProfileSkeleton,
  SnehSkeleton,
} from "@/components/events/page-skeletons"
import {
  HomeSkeleton,
  PlaceSkeleton,
  PostDetailSkeleton,
  SearchSkeleton,
  TagSkeleton,
} from "@/components/feed/page-skeletons"
import { PageColumn, PageWithRail, RailSkeleton } from "@/components/layout/page-columns"
import {
  InboxSkeleton,
  NewChatSkeleton,
  NotificationsSkeleton,
  RequestsSkeleton,
  ThreadSkeleton,
} from "@/components/messages/page-skeletons"
import {
  CollectionSkeleton,
  FollowersSkeleton,
  InsightsSkeleton,
  ProfileSkeleton,
  SettingsSkeleton,
} from "@/components/profile/page-skeletons"
import { Skeleton } from "@/components/ui/skeleton"

const Title = () => <Skeleton className="mb-5 h-8 w-48 rounded-full" />

/** Neutral shape when the route isn't known yet (prerendered dynamic routes before hydration). */
export function GenericPageSkeleton() {
  return (
    <PageWithRail rail={<RailSkeleton />}>
      <Title />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-[132px] rounded-[24px]" />
        <Skeleton className="h-[420px] rounded-[24px]" />
      </div>
    </PageWithRail>
  )
}

/** Simple form pages (create, report, Sneh setup) */
function FormSkeleton() {
  return (
    <PageColumn width="max-w-[680px]">
      <Title />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-[16px]" />
        ))}
      </div>
    </PageColumn>
  )
}

const SettingsIndex = () => <SettingsSkeleton variant="index" />
const SettingsPage = () => <SettingsSkeleton variant="page" />

/** First match wins: specific routes before their parents. */
const ROUTES: [RegExp, () => React.ReactNode][] = [
  [/^\/(home|guest)$/, HomeSkeleton],
  [/^\/post\/[^/]+$/, PostDetailSkeleton],
  [/^\/search$/, SearchSkeleton],
  [/^\/tag\//, TagSkeleton],
  [/^\/place\//, PlaceSkeleton],
  [/^\/clips\/upload$/, UploadClipSkeleton],
  [/^\/clips(\/|$)/, ClipsSkeleton],
  [/^\/sounds\//, SoundSkeleton],
  [/^\/stories\/create$/, CreateStorySkeleton],
  [/^\/stories\//, StoryViewerSkeleton],
  [/^\/messages\/requests$/, RequestsSkeleton],
  [/^\/messages\/new$/, NewChatSkeleton],
  [/^\/messages\/[^/]+$/, ThreadSkeleton],
  [/^\/messages$/, InboxSkeleton],
  [/^\/notifications$/, NotificationsSkeleton],
  [/^\/u\/[^/]+\/followers/, FollowersSkeleton],
  [/^\/u\/[^/]+\/collections\/[^/]+$/, CollectionSkeleton],
  [/^\/u\//, ProfileSkeleton],
  [/^\/events\/new$/, EventFormSkeleton],
  [/^\/events\/[^/]+\/edit$/, EventFormSkeleton],
  [/^\/events\/[^/]+$/, EventDetailSkeleton],
  [/^\/events$/, EventsSkeleton],
  [/^\/sneh\/likes$/, SnehLikesSkeleton],
  [/^\/sneh\/matches$/, SnehMatchesSkeleton],
  [/^\/sneh\/profile$/, SnehProfileSkeleton],
  [/^\/sneh$/, SnehSkeleton],
  [/^\/settings$/, SettingsIndex],
  [/^\/settings\//, SettingsPage],
  [/^\/insights$/, InsightsSkeleton],
  [/^\/(create|report|sneh)(\/|$)/, FormSkeleton],
]

export function RouteSkeleton({ pathname }: { pathname: string }) {
  const Shape = ROUTES.find(([re]) => re.test(pathname))?.[1] ?? GenericPageSkeleton
  return (
    <div aria-busy="true" aria-label="Loading">
      <Shape />
    </div>
  )
}
