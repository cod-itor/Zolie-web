"use client"

import { useState } from "react"
import Link from "next/link"
import { Pin, Send, Smile } from "lucide-react"
import { toast } from "sonner"

import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { addComment } from "@/lib/api/mutations"
import { hasKhmer } from "@/lib/format"
import { cn } from "@/lib/utils"
import { me } from "@/mocks/users"
import type { CommentResponse } from "@/types/api"

export function CommentItem({ comment, nested = false }: { comment: CommentResponse; nested?: boolean }) {
  const [liked, setLiked] = useState(comment.likedByMe)
  const km = hasKhmer(comment.text)
  return (
    <li className={cn("flex gap-3", nested && "ml-12")}>
      <Link
        href={`/u/${comment.author.username}`}
        className="shrink-0 rounded-full outline-none focus-visible:shadow-focus"
      >
        <UserAvatar src={comment.author.avatarUrl} alt="" size={nested ? 32 : 40} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="rounded-[18px] rounded-tl-[6px] bg-subtle px-4 py-2.5">
          <p className="flex items-center gap-2 text-title-s">
            <Link href={`/u/${comment.author.username}`} className="hover:underline">
              {comment.author.displayName}
            </Link>
            {comment.isPinned && (
              <span className="flex items-center gap-1 text-label-s text-faint">
                <Pin className="size-3" /> Pinned
              </span>
            )}
          </p>
          <p
            lang={km ? "km" : undefined}
            className={cn("text-foreground", km ? "font-khmer text-km-body" : "text-body-m")}
          >
            {comment.text}
          </p>
        </div>
        <div className="mt-1 flex items-center gap-4 px-2 text-label-s text-faint">
          <RelativeTime iso={comment.createdAt} />
          <button
            type="button"
            onClick={() => setLiked((l) => !l)}
            aria-pressed={liked}
            className={cn("hover:underline", liked && "text-brand-text")}
          >
            Like
          </button>
          <button type="button" className="hover:underline">
            Reply
          </button>
          <span className="flex items-center gap-1">
            💜 {comment.likeCount + (liked && !comment.likedByMe ? 1 : !liked && comment.likedByMe ? -1 : 0)}
          </span>
        </div>
        {comment.replies && comment.replies.length > 0 && (
          <ul className="mt-3 flex flex-col gap-3">
            {comment.replies.map((r) => (
              <CommentItem key={r.id} comment={r} nested />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

export function CommentList({ comments }: { comments: CommentResponse[] }) {
  const [list, setList] = useState(comments)
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4" aria-label="Comments">
        {list.map((c) => (
          <CommentItem key={c.id} comment={c} />
        ))}
      </ul>
      <CommentComposer
        onSend={(text) =>
          setList((l) => [
            ...l,
            {
              id: `local-${l.length}`,
              postId: "",
              author: me,
              text,
              createdAt: new Date().toISOString(),
              likeCount: 0,
              likedByMe: false,
              replyCount: 0,
            },
          ])
        }
      />
    </div>
  )
}

export function CommentComposer({ onSend, postId = "" }: { onSend?: (text: string) => void; postId?: string }) {
  const [text, setText] = useState("")
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const t = text.trim()
        if (!t) return
        onSend?.(t)
        void addComment(postId, t)
        setText("")
        toast.success("Comment posted")
      }}
    >
      <UserAvatar src={me.avatarUrl} alt="" size={36} />
      <label className="flex h-11 flex-1 items-center gap-2 rounded-full border border-line bg-surface pr-1.5 pl-4 focus-within:border-primary focus-within:shadow-focus">
        <span className="sr-only">Add a comment</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment…"
          className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
        />
        <Smile className="size-5 text-muted-foreground" aria-hidden="true" />
        <button
          type="submit"
          aria-label="Post comment"
          disabled={!text.trim()}
          className="flex size-8 items-center justify-center rounded-full bg-primary text-white transition-opacity disabled:opacity-40"
        >
          <Send className="size-4" />
        </button>
      </label>
    </form>
  )
}
