import { getStories } from "@/lib/api"

import { StoryBubble } from "./side-panels"

/** Horizontal story rings above the feed on phones and tablets. */
export async function StoriesStrip({ className = "" }: { className?: string }) {
  const stories = await getStories()
  return (
    <nav aria-label="Stories" className={`-mx-4 scrollbar-none overflow-x-auto px-4 ${className}`}>
      <ul className="flex gap-2">
        {stories.map((s, i) => (
          <li key={s.id}>
            <StoryBubble
              href={i === 0 ? "/stories/create" : `/stories/${s.author.username}`}
              src={s.author.avatarUrl}
              label={i === 0 ? "Your story" : s.author.username}
              ring={s.closeFriends ? "close-friends" : s.seen ? "seen" : "story"}
              isMe={i === 0}
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}
