import Link from "next/link"
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Image as ImageIcon,
  Laptop,
  Mail,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { AsideCard, GradientAside, SetupSteps } from "./auth-shell"
import { DeviceLine } from "./device-line"

export const loginAside = (
  <>
    <GradientAside
      title="Everything Cambodia shares"
      items={[
        { icon: <ImageIcon />, text: "Photos, polls and Clips from friends" },
        { icon: <MessageSquareText />, text: "Chats, groups and voice notes" },
        { icon: <Calendar />, text: "What’s on near you this weekend" },
      ]}
    />
    <AsideCard icon={<Mail />} title="No password? No problem">
      <p>Get a 6-digit code by email and log in without typing a password.</p>
      <Link
        href="/login/code"
        className="mt-3 inline-flex items-center gap-1 text-label-m text-brand-text hover:underline"
      >
        Log in with email code <ArrowRight className="size-3.5" />
      </Link>
    </AsideCard>
    <AsideCard icon={<ShieldCheck />} title="Safe by design" tone="success">
      <ul className="flex flex-col gap-3">
        {[
          "Teens start private, with Sneh switched off",
          "Sneh is 18+ and kept separate from your feed",
          "Every report is reviewed by a person",
        ].map((t) => (
          <li key={t} className="flex gap-2.5">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Check className="size-3" strokeWidth={3} />
            </span>
            {t}
          </li>
        ))}
      </ul>
    </AsideCard>
  </>
)

export const inboxAside = (
  <>
    <AsideCard icon={<Mail />} title="Open your inbox">
      <p>Look for an email from no-reply@zolie.app. It usually arrives in under a minute.</p>
      <div className="mt-3 flex gap-2">
        <Button variant="outline" size="sm" asChild>
          <a href="https://mail.google.com" target="_blank" rel="noreferrer">
            Open Gmail <ArrowRight />
          </a>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href="https://outlook.live.com" target="_blank" rel="noreferrer">
            Open Outlook <ArrowRight />
          </a>
        </Button>
      </div>
    </AsideCard>
    <AsideCard title="Didn’t get the code?">
      <ul className="flex flex-col gap-2.5">
        <li className="flex gap-2">
          <Mail className="mt-0.5 size-4 shrink-0" /> Check Spam and Promotions — it comes from no-reply@zolie.app
        </li>
        <li className="flex gap-2">
          <Clock className="mt-0.5 size-4 shrink-0" /> Codes expire after 10 minutes, so use the newest one
        </li>
        <li className="flex gap-2">
          <RefreshCw className="mt-0.5 size-4 shrink-0" /> You can ask for a new code once the timer ends
        </li>
      </ul>
      <Link
        href="/settings/help"
        className="mt-3 inline-flex min-h-6 items-center text-label-m text-brand-text hover:underline"
      >
        Still stuck? Contact help →
      </Link>
    </AsideCard>
    <section className="rounded-[24px] border border-line bg-surface p-5 text-body-s text-muted-foreground">
      <p className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-[12px] bg-subtle text-foreground">
          <Laptop className="size-5" />
        </span>
        <span>
          <span className="block text-caption">Logging in on</span>
          <DeviceLine />
        </span>
      </p>
      <p className="mt-3">Not you? Ignore the email — nobody can log in without the code.</p>
    </section>
  </>
)

export const signupAside = (
  <>
    <SetupSteps current={0} />
    <GradientAside
      title="What you get"
      items={[
        { text: "Feed, Clips and 24-hour stories" },
        { text: "Chats and group chats" },
        { text: "Local events and RSVPs" },
        { text: "Sneh dating if you’re 18+" },
      ]}
    />
  </>
)
