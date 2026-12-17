import Image from "next/image"
import Link from "next/link"
import {
  Calendar,
  Camera,
  ChartNoAxesColumn,
  Ellipsis,
  FolderOpen,
  Layers,
  Link as LinkIcon,
  Lock,
  MapPin,
  MessageSquareText,
  Pencil,
  Pin,
  Play,
  Send,
  Settings,
  Video,
} from "lucide-react"

import { EmptyState, VerifiedBadge } from "@/components/shared/bits"
import { AvatarStack, UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { fullNumber, monthYear } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { ProfileResponse } from "@/types/api"

import { FollowButton } from "./follow-button"

export type ProfileTab = "posts" | "clips" | "saved" | "collections"

/** Profile header + tabs (Figma: Profile · Own / Someone else / Private). */
export function ProfileHeader({ profile, tab }: { profile: ProfileResponse; tab: ProfileTab }) {
  const base = `/u/${profile.username}`
  const locked = profile.isPrivate && !profile.isFollowing && !profile.isMe
  const tabs: { id: ProfileTab; label: string; href: string; count?: number; own?: boolean }[] = [
    { id: "posts", label: "Posts", href: base, count: profile.postCount },
    { id: "clips", label: "Clips", href: `${base}/clips` },
    { id: "saved", label: "Saved", href: `${base}/saved`, own: true },
    { id: "collections", label: "Collections", href: `${base}/collections`, own: true },
  ]
  return (
    <>
      <div className="relative aspect-[3/1] overflow-hidden rounded-[24px] bg-subtle md:aspect-[834/240] md:rounded-[28px]">
        {profile.coverUrl && (
          <Image
            src={profile.coverUrl}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 834px, 100vw"
            className="object-cover"
          />
        )}
        {profile.isMe && (
          <Button variant="glass" size="sm" className="absolute right-3 bottom-3 bg-black/45">
            <Camera /> Edit cover
          </Button>
        )}
      </div>

      <div className="relative px-1 md:px-6">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <UserAvatar
            src={profile.avatarUrl}
            alt={`${profile.displayName}’s photo`}
            size={128}
            ring={profile.isMe || profile.username === "dara.pp" ? "story" : "none"}
            online={!profile.isMe && profile.isOnline}
            priority
            className="-mt-14 border-4 border-background bg-background max-md:!size-24 md:-mt-16"
          />
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="flex items-center gap-2 text-h2 md:text-[36px] md:leading-[44px] md:font-bold md:tracking-[-0.015em]">
              {profile.displayName}
              {profile.isVerified && <VerifiedBadge className="size-5" />}
              {profile.isPrivate && <Lock className="size-5 text-muted-foreground" aria-label="Private account" />}
            </h1>
            {profile.khmerName && (
              <p lang="km" className="font-khmer text-km-title text-muted-foreground">
                {profile.khmerName}
              </p>
            )}
          </div>
          <div className="hidden items-center gap-2 pb-2 md:flex">
            <ProfileActions profile={profile} />
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-s text-muted-foreground">
          <li className="text-title-s text-foreground">@{profile.username}</li>
          {profile.location && (
            <li className="flex items-center gap-1">
              <MapPin className="size-3.5" /> {profile.location}
            </li>
          )}
          <li className="flex items-center gap-1">
            <Calendar className="size-3.5" /> Joined {monthYear(profile.joinedAt)}
          </li>
          {profile.website && (
            <li className="flex items-center gap-1">
              <LinkIcon className="size-3.5" />
              <a
                href={`https://${profile.website}`}
                target="_blank"
                rel="noreferrer"
                className="text-brand-text hover:underline"
              >
                {profile.website}
              </a>
            </li>
          )}
        </ul>
        {!locked && profile.bio && <p className="mt-3 max-w-[560px] text-body-m text-foreground">{profile.bio}</p>}
        <dl className="mt-3 flex gap-6 text-body-m">
          {[
            ["posts", profile.postCount, null],
            ["followers", profile.followerCount, `/u/${profile.username}/followers`],
            ["following", profile.followingCount, `/u/${profile.username}/followers?tab=following`],
          ].map(([label, n, href]) => (
            <div key={label as string} className="flex gap-1.5">
              <dt className="sr-only">{label}</dt>
              <dd>
                {href && !locked ? (
                  <Link href={href as string} className="hover:underline">
                    <strong className="font-bold">{fullNumber(n as number)}</strong>{" "}
                    <span className="text-muted-foreground">{label}</span>
                  </Link>
                ) : (
                  <>
                    <strong className="font-bold">{fullNumber(n as number)}</strong>{" "}
                    <span className="text-muted-foreground">{label}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
        {!profile.isMe && profile.mutualFollowers.length > 0 && (
          <p className="mt-3 flex items-center gap-2 text-caption text-muted-foreground">
            <AvatarStack srcs={profile.mutualFollowers.map((u) => u.avatarUrl)} size={22} />
            Followed by {profile.mutualFollowers[0].displayName.split(" ")[0]},{" "}
            {profile.mutualFollowers[1]?.displayName.split(" ")[0]} and 8 others you know
          </p>
        )}
        <div className="mt-4 flex gap-2 md:hidden">
          <ProfileActions profile={profile} mobile />
        </div>

        {!locked && profile.highlights.length > 0 && (
          <section aria-labelledby="places-h" className="mt-6">
            <h2 id="places-h" className="text-title-s">
              Favourite places
            </h2>
            <ul className="-mx-4 mt-3 scrollbar-none flex gap-2.5 overflow-x-auto px-4 md:mx-0 md:px-0">
              {profile.highlights.map((h) => (
                <li key={h.id} className="w-[112px] shrink-0">
                  <Link
                    href="/place/pl_kampot"
                    className="group block rounded-[14px] outline-none focus-visible:shadow-focus"
                  >
                    <span className="relative block aspect-[112/90] overflow-hidden rounded-[14px] bg-subtle">
                      <Image
                        src={h.coverUrl}
                        alt=""
                        fill
                        sizes="112px"
                        className="object-cover transition-transform group-hover:scale-105"
                      />
                    </span>
                    <span className="mt-1.5 block truncate text-label-s">{h.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {!locked && (
        <nav
          aria-label="Profile sections"
          className="mt-6 scrollbar-none flex gap-1 overflow-x-auto border-b border-line"
        >
          {tabs
            .filter((t) => !t.own || profile.isMe)
            .map((t) => (
              <Link
                key={t.id}
                href={t.href}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-2 text-title-s outline-none focus-visible:shadow-focus",
                  tab === t.id
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {t.count != null && tab === t.id && (
                  <span className="rounded-full bg-brand-soft px-2 text-label-s text-on-soft">{t.count}</span>
                )}
              </Link>
            ))}
        </nav>
      )}
    </>
  )
}

function ProfileActions({ profile, mobile }: { profile: ProfileResponse; mobile?: boolean }) {
  if (profile.isMe)
    return (
      <>
        <Button variant="secondary" asChild className={cn(mobile && "flex-1")}>
          <Link href="/settings/profile">
            <Pencil /> Edit profile
          </Link>
        </Button>
        <Button variant="outline" asChild className={cn(mobile && "flex-1")}>
          <Link href="/insights">
            <ChartNoAxesColumn /> Insights
          </Link>
        </Button>
        <Button variant="ghost" size="icon" aria-label="Share profile">
          <Send />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Settings" asChild>
          <Link href="/settings">
            <Settings />
          </Link>
        </Button>
      </>
    )
  return (
    <>
      <FollowButton
        userId={profile.id}
        name={profile.displayName}
        initial={profile.isFollowing}
        followsMe={profile.followsMe}
        isPrivate={profile.isPrivate}
        className={cn(mobile && "flex-1")}
      />
      {(!profile.isPrivate || profile.isFollowing) && (
        <Button variant="outline" asChild className={cn(mobile && "flex-1")}>
          <Link href="/messages">
            <MessageSquareText /> Message
          </Link>
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label="More options">
        <Ellipsis />
      </Button>
    </>
  )
}

export function PrivateNotice({ profile }: { profile: ProfileResponse }) {
  const first = profile.displayName.split(" ")[0]
  return (
    <div className="mt-6 rounded-[28px] border border-line bg-surface">
      <EmptyState
        icon={<Lock />}
        title="This account is private"
        description={`Follow ${first} to see their posts, clips and stories.`}
        action={<FollowButton userId={profile.id} name={profile.displayName} isPrivate />}
      />
    </div>
  )
}

export type GridItem = { id: string; url: string; kind: "PHOTO" | "CAROUSEL" | "VIDEO"; pinned?: boolean; alt: string }

export function PostGrid({ items, aspect = "square" }: { items: GridItem[]; aspect?: "square" | "tall" }) {
  return (
    <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3">
      {items.map((p) => (
        <li key={p.id}>
          <Link
            href={
              p.kind === "VIDEO" && aspect === "tall" ? "/clips" : `/post/${p.id.startsWith("p_") ? p.id : "p_angkor"}`
            }
            className={cn(
              "group relative block overflow-hidden bg-subtle outline-none focus-visible:shadow-focus md:rounded-[16px]",
              aspect === "tall" ? "aspect-[9/16]" : "aspect-square",
            )}
          >
            <Image
              src={p.url}
              alt={p.alt}
              fill
              sizes="(min-width: 1024px) 270px, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {p.pinned && (
              <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-label-s text-white">
                <Pin className="size-3" /> Pinned
              </span>
            )}
            {!p.pinned && p.kind !== "PHOTO" && aspect === "square" && (
              <span
                className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"
                aria-label={p.kind === "VIDEO" ? "Video" : "Carousel"}
              >
                {p.kind === "VIDEO" ? <Video className="size-3.5" /> : <Layers className="size-3.5" />}
              </span>
            )}
            {aspect === "tall" && (
              <span className="absolute bottom-2 left-2 flex items-center gap-1 text-label-s text-white drop-shadow">
                <Play className="size-3 fill-current" /> 12.4K
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Collections() {
  const sets = [
    { name: "Weekend trips", count: 24, imgs: ["kampot-boats", "beach", "bamboo-road"] },
    { name: "Eat this", count: 41, imgs: ["kuyteav", "amok", "curry-bowl"] },
    { name: "Temples", count: 12, imgs: ["bayon-face", "taprohm", "angkor-sunset"] },
    { name: "Design inspo", count: 8, imgs: ["royal-palace", "temple-gold", "independence"] },
  ]
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
      {sets.map((s) => (
        <li key={s.name}>
          <Link href="#" className="group block rounded-[20px] outline-none focus-visible:shadow-focus">
            <span className="grid aspect-square grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-[20px]">
              {s.imgs.map((img, i) => (
                <span key={img} className={cn("relative bg-subtle", i === 0 && "row-span-2")}>
                  <Image src={`/images/photos/${img}.webp`} alt="" fill sizes="200px" className="object-cover" />
                </span>
              ))}
            </span>
            <span className="mt-2 block text-title-s">{s.name}</span>
            <span className="block text-caption text-faint">{s.count} saved</span>
          </Link>
        </li>
      ))}
      <li>
        <button
          type="button"
          className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-line-default text-label-m text-muted-foreground hover:border-primary hover:text-brand-text"
        >
          <FolderOpen className="size-6" /> New collection
        </button>
      </li>
    </ul>
  )
}
