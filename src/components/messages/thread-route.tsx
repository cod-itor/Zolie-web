"use client"

import { useParams } from "next/navigation"

import { Thread } from "./thread"

/** Reads the id on the client so the thread remounts fresh per conversation. */
export function ThreadRoute() {
  const { id } = useParams<{ id: string }>()
  return <Thread key={id} id={id} />
}
