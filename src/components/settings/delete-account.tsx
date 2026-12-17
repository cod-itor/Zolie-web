"use client"

import { useState } from "react"
import { Download, PauseCircle, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function DeleteAccount() {
  const [confirm, setConfirm] = useState("")
  return (
    <>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 className="text-title-m">Before you go</h2>
        <ul className="mt-3 flex flex-col gap-3 text-body-m">
          <li className="flex gap-3">
            <PauseCircle className="size-5 shrink-0 text-brand-text" /> Need a break instead? You can deactivate and
            come back any time — nothing is deleted.
          </li>
          <li className="flex gap-3">
            <Download className="size-5 shrink-0 text-brand-text" /> Download your photos, clips and messages first.
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => toast("Your account is deactivated. Log in again to come back.")}>
            Deactivate instead
          </Button>
          <Button variant="outline" onClick={() => toast.success("We’ll email you a download link")}>
            <Download /> Download my data
          </Button>
        </div>
      </section>
      <section className="rounded-[24px] border border-danger/30 bg-danger-soft p-5">
        <h2 className="flex items-center gap-2 text-title-m text-danger">
          <TriangleAlert className="size-5" /> Delete account
        </h2>
        <p className="mt-1 text-body-s text-muted-foreground">
          This deletes your profile, posts, clips, messages and Sneh profile after 30 days. You can cancel by logging in
          during those 30 days.
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" className="mt-4">
              Delete my account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription className="text-body-m text-muted-foreground">
              Type <strong className="text-foreground">DELETE</strong> to confirm. You have 30 days to change your mind.
            </DialogDescription>
            <label htmlFor="confirm-delete" className="sr-only">
              Type DELETE to confirm
            </label>
            <input
              id="confirm-delete"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="h-12 rounded-md border border-line-default bg-surface px-4 text-body-l outline-none focus-visible:border-danger"
              autoComplete="off"
            />
            <DialogFooter>
              <Button
                variant="destructive"
                disabled={confirm !== "DELETE"}
                onClick={() => toast.error("Account scheduled for deletion in 30 days")}
              >
                Delete account
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </>
  )
}
