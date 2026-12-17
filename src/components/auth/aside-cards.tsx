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

import { AsideCard, GradientAside, Tx } from "./auth-shell"
import { DeviceLine } from "./device-line"

export const loginAside = (
  <>
    <GradientAside
      title={{ en: "Everything Cambodia shares", km: "អ្វីៗដែលកម្ពុជាចែករំលែក" }}
      items={[
        {
          icon: <ImageIcon />,
          text: { en: "Photos, polls and Clips from friends", km: "រូបថត ការស្ទង់មតិ និងក្លីបពីមិត្តភក្តិ" },
        },
        {
          icon: <MessageSquareText />,
          text: { en: "Chats, groups and voice notes", km: "ការជជែក ក្រុម និងសារជាសំឡេង" },
        },
        {
          icon: <Calendar />,
          text: { en: "What’s on near you this weekend", km: "មានអ្វីនៅជិតអ្នកចុងសប្តាហ៍នេះ" },
        },
      ]}
    />
    <AsideCard icon={<Mail />} title={{ en: "No password? No problem", km: "គ្មានពាក្យសម្ងាត់? មិនអីទេ" }} sheen>
      <p>
        <Tx
          en="Get a 6-digit code by email and log in without typing a password."
          km="ទទួលលេខកូដ ៦ ខ្ទង់តាមអ៊ីមែល ហើយចូលដោយមិនចាំបាច់វាយពាក្យសម្ងាត់។"
        />
      </p>
      <Link
        href="/login/code"
        className="group mt-3 inline-flex items-center gap-1 text-label-m text-brand-text hover:underline"
      >
        <Tx en="Log in with email code" km="ចូលដោយលេខកូដអ៊ីមែល" />
        <ArrowRight className="size-3.5 transition-transform duration-standard group-hover:translate-x-0.5" />
      </Link>
    </AsideCard>
    <AsideCard icon={<ShieldCheck />} title={{ en: "Safe by design", km: "សុវត្ថិភាពតាំងពីដើម" }} tone="success">
      <ul className="flex flex-col gap-3">
        {[
          { en: "Teens start private, with Sneh switched off", km: "យុវវ័យចាប់ផ្តើមជាគណនីឯកជន ហើយស្នេហ៍ត្រូវបានបិទ" },
          { en: "Sneh is 18+ and kept separate from your feed", km: "ស្នេហ៍សម្រាប់អាយុ ១៨+ និងនៅដាច់ពីព័ត៌មានរបស់អ្នក" },
          { en: "Every report is reviewed by a person", km: "រាល់របាយការណ៍ត្រូវបានពិនិត្យដោយមនុស្ស" },
        ].map((t) => (
          <li key={t.en} className="flex gap-2.5">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <Check className="size-3" strokeWidth={3} />
            </span>
            <Tx {...t} />
          </li>
        ))}
      </ul>
    </AsideCard>
  </>
)

export const inboxAside = (
  <>
    <AsideCard icon={<Mail />} title={{ en: "Open your inbox", km: "បើកប្រអប់សំបុត្ររបស់អ្នក" }}>
      <p>
        <Tx
          en="Look for an email from no-reply@zolie.app. It usually arrives in under a minute."
          km="រកមើលអ៊ីមែលពី no-reply@zolie.app។ ជាធម្មតាវាមកដល់ក្នុងរយៈពេលតិចជាងមួយនាទី។"
        />
      </p>
      <div className="mt-3 flex gap-2">
        <Button variant="outline" size="sm" asChild className="press">
          <a href="https://mail.google.com" target="_blank" rel="noreferrer">
            <Tx en="Open Gmail" km="បើក Gmail" /> <ArrowRight />
          </a>
        </Button>
        <Button variant="outline" size="sm" asChild className="press">
          <a href="https://outlook.live.com" target="_blank" rel="noreferrer">
            <Tx en="Open Outlook" km="បើក Outlook" /> <ArrowRight />
          </a>
        </Button>
      </div>
    </AsideCard>
    <AsideCard title={{ en: "Didn’t get the code?", km: "មិនបានទទួលលេខកូដ?" }}>
      <ul className="flex flex-col gap-2.5">
        <li className="flex gap-2">
          <Mail className="mt-0.5 size-4 shrink-0" />
          <Tx
            en="Check Spam and Promotions — it comes from no-reply@zolie.app"
            km="ពិនិត្យ Spam និង Promotions — វាមកពី no-reply@zolie.app"
          />
        </li>
        <li className="flex gap-2">
          <Clock className="mt-0.5 size-4 shrink-0" />
          <Tx en="Codes expire after 10 minutes, so use the newest one" km="លេខកូដផុតកំណត់ក្រោយ ១០ នាទី ដូច្នេះប្រើលេខកូដថ្មីបំផុត" />
        </li>
        <li className="flex gap-2">
          <RefreshCw className="mt-0.5 size-4 shrink-0" />
          <Tx en="You can ask for a new code once the timer ends" km="អ្នកអាចស្នើលេខកូដថ្មីបាន នៅពេលម៉ោងរាប់ថយក្រោយចប់" />
        </li>
      </ul>
      <Link
        href="/settings/help"
        className="mt-3 inline-flex min-h-6 items-center text-label-m text-brand-text hover:underline"
      >
        <Tx en="Still stuck? Contact help →" km="នៅតែមានបញ្ហា? ទាក់ទងជំនួយ →" />
      </Link>
    </AsideCard>
    <section className="rounded-[24px] border border-line bg-surface p-5 text-body-s text-muted-foreground">
      <p className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-[12px] bg-subtle text-foreground">
          <Laptop className="size-5" />
        </span>
        <span>
          <span className="block text-caption">
            <Tx en="Logging in on" km="កំពុងចូលនៅលើ" />
          </span>
          <DeviceLine />
        </span>
      </p>
      <p className="mt-3">
        <Tx
          en="Not you? Ignore the email — nobody can log in without the code."
          km="មិនមែនអ្នក? កុំខ្វល់ពីអ៊ីមែលនោះ — គ្មាននរណាអាចចូលបានដោយគ្មានលេខកូដទេ។"
        />
      </p>
    </section>
  </>
)
