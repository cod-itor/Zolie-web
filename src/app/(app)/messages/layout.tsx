import { MessagesPane } from "@/components/messages/messages-pane"

export default function MessagesLayout({ children }: LayoutProps<"/messages">) {
  return (
    // The single <main> landmark for every /messages route (the shell's #main wrapper is a div)
    <main className="flex h-dvh overflow-hidden">
      <MessagesPane />
      {children}
    </main>
  )
}
