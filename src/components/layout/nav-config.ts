import {
  Calendar,
  Compass,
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

/**
 * Main navigation (members), most used first. `profileHref` is filled from the signed-in user.
 * Notifications live in the top-right bell (dropdown); /notifications stays as its "See all".
 */
export function navItems(profileHref: string): NavItem[] {
  return [
    { label: { en: "Home", km: "ទំព័រដើម" }, href: "/home", icon: House, match: ["/post"] },
    { label: { en: "Search", km: "ស្វែងរក" }, href: "/search", icon: Search, match: ["/tag", "/place"] },
    { label: { en: "Clips", km: "ក្លីប" }, href: "/clips", icon: SquarePlay, match: ["/sounds"] },
    {
      label: { en: "Messages", km: "សារ" },
      href: "/messages",
      icon: MessageSquareText,
      badgeKey: "messages",
    },
    { label: { en: "Events", km: "ព្រឹត្តិការណ៍" }, href: "/events", icon: Calendar },
    { label: { en: "Sneh", km: "ស្នេហ៍" }, href: "/sneh", icon: Heart, adultOnly: true },
    { label: { en: "Profile", km: "ប្រវត្តិរូប" }, href: profileHref, icon: User, match: ["/insights"] },
  ]
}

/** Guests see only what they can open without an account (no links that bounce to the login page). */
export function guestNavItems(): NavItem[] {
  return [
    { label: { en: "Explore", km: "រុករក" }, href: "/guest", icon: Compass, match: ["/post", "/u"] },
    { label: { en: "Search", km: "ស្វែងរក" }, href: "/search", icon: Search, match: ["/tag", "/place"] },
    { label: { en: "Clips", km: "ក្លីប" }, href: "/clips", icon: SquarePlay, match: ["/sounds"] },
    { label: { en: "Events", km: "ព្រឹត្តិការណ៍" }, href: "/events", icon: Calendar },
  ]
}

export function isActive(pathname: string, item: Pick<NavItem, "href" | "match">) {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
