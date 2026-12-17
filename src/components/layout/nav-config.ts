import {
  Bell,
  Calendar,
  Heart,
  House,
  MessageSquareText,
  Search,
  SquarePlay,
  User,
  type LucideIcon,
} from "lucide-react"

import type { Copy } from "@/lib/i18n/locale"

export type NavItem = {
  label: Copy
  href: string
  icon: LucideIcon
  badgeKey?: "messages" | "notifications"
  /** extra path prefixes that should mark this item active */
  match?: string[]
  /** hidden for teen accounts (Sneh is 18+) */
  adultOnly?: boolean
}

/** Main navigation. `profileHref` is filled from the signed-in user. */
export function navItems(profileHref: string): NavItem[] {
  return [
    { label: { en: "Home", km: "ទំព័រដើម" }, href: "/home", icon: House, match: ["/post"] },
    { label: { en: "Clips", km: "ក្លីប" }, href: "/clips", icon: SquarePlay, match: ["/sounds"] },
    { label: { en: "Sneh", km: "ស្នេហ៍" }, href: "/sneh", icon: Heart, adultOnly: true },
    {
      label: { en: "Messages", km: "សារ" },
      href: "/messages",
      icon: MessageSquareText,
      badgeKey: "messages",
    },
    {
      label: { en: "Notifications", km: "ការជូនដំណឹង" },
      href: "/notifications",
      icon: Bell,
      badgeKey: "notifications",
    },
    { label: { en: "Search", km: "ស្វែងរក" }, href: "/search", icon: Search, match: ["/tag", "/place"] },
    { label: { en: "Events", km: "ព្រឹត្តិការណ៍" }, href: "/events", icon: Calendar },
    { label: { en: "Profile", km: "ប្រវត្តិរូប" }, href: profileHref, icon: User, match: ["/insights"] },
  ]
}

export function isActive(pathname: string, item: Pick<NavItem, "href" | "match">) {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
