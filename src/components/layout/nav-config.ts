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

import { me } from "@/mocks/users"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  badgeKey?: "messages" | "notifications"
  /** extra path prefixes that should mark this item active */
  match?: string[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/home", icon: House, match: ["/post"] },
  { label: "Clips", href: "/clips", icon: SquarePlay, match: ["/sounds"] },
  { label: "Sneh", href: "/sneh", icon: Heart },
  { label: "Messages", href: "/messages", icon: MessageSquareText, badgeKey: "messages" },
  { label: "Notifications", href: "/notifications", icon: Bell, badgeKey: "notifications" },
  { label: "Search", href: "/search", icon: Search, match: ["/tag", "/place"] },
  { label: "Events", href: "/events", icon: Calendar },
  { label: "Profile", href: `/u/${me.username}`, icon: User, match: ["/insights"] },
]

/** Unread counts shown in the navigation (would come from the API / websocket). */
export const NAV_BADGES = { messages: 4, notifications: 12 }

export function isActive(pathname: string, item: NavItem) {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
