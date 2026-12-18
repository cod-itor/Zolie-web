import { Ban, Flag, Globe, HeartHandshake, Lock, Shield, Users } from "lucide-react"
import { cn } from "@/lib/utils"

import { DrawCheck } from "./craft"
import s from "./landing.module.css"
import { T } from "./t"
import { css, SectionHead } from "./ui"

const ITEMS = [
  {
    icon: Lock,
    title: { en: "Teens start private", km: "យុវវ័យចាប់ផ្តើមជាគណនីឯកជន" },
    text: {
      en: "Accounts for under-18s start private, with Sneh switched off.",
      km: "គណនីរបស់អ្នកអាយុក្រោម ១៨ ឆ្នាំ ចាប់ផ្តើមជាឯកជន ហើយស្នេហ៍ត្រូវបានបិទ។",
    },
    toggle: true,
  },
  {
    icon: HeartHandshake,
    title: { en: "Sneh is 18+ and separate", km: "ស្នេហ៍សម្រាប់អាយុ ១៨+ និងនៅដាច់ដោយឡែក" },
    text: {
      en: "Dating has its own space and its own profile, never mixed into your feed.",
      km: "ការណាត់ជួបមានកន្លែង និងប្រវត្តិរូបផ្ទាល់ខ្លួន មិនដែលលាយឡំក្នុងព័ត៌មានរបស់អ្នកទេ។",
    },
  },
  {
    icon: Flag,
    title: { en: "Real people review reports", km: "មនុស្សពិតៗពិនិត្យរបាយការណ៍" },
    text: {
      en: "Every report is reviewed by a person, in Khmer or English.",
      km: "រាល់របាយការណ៍ត្រូវបានពិនិត្យដោយមនុស្ស ជាភាសាខ្មែរ ឬអង់គ្លេស។",
    },
  },
  {
    icon: Users,
    title: { en: "Close friends", km: "មិត្តជិតស្និទ្ធ" },
    text: {
      en: "Share some stories only with the people you pick.",
      km: "ចែករំលែករឿងខ្លះតែជាមួយមនុស្សដែលអ្នកជ្រើសរើសប៉ុណ្ណោះ។",
    },
  },
  {
    icon: Ban,
    title: { en: "Block and restrict", km: "ប្លុក និងដាក់កម្រិត" },
    text: {
      en: "Stop someone quietly, without them getting a notice.",
      km: "បញ្ឈប់នរណាម្នាក់ដោយស្ងាត់ៗ ដោយគេមិនទទួលបានការជូនដំណឹង។",
    },
  },
  {
    icon: Globe,
    title: { en: "Public or private, your call", km: "សាធារណៈ ឬឯកជន អ្នកជាអ្នកសម្រេច" },
    text: {
      en: "Choose when you sign up and change it any time.",
      km: "ជ្រើសរើសពេលចុះឈ្មោះ ហើយប្តូរបានគ្រប់ពេល។",
    },
  },
]

/** "Private account" switch that flips on as the card scrolls into view (transform + opacity only). */
function PrivateSwitch() {
  return (
    <div
      aria-hidden="true"
      className="mt-5 flex items-center justify-between rounded-[16px] border border-line bg-canvas px-3.5 py-3"
    >
      <span className="flex items-center gap-2 text-title-s">
        <Lock className="size-4 text-brand-text" />
        <T en="Private account" km="គណនីឯកជន" kmClassName="text-km-small font-semibold" />
      </span>
      <span className="relative h-6 w-11 overflow-hidden rounded-full bg-line-default">
        <span className={cn("absolute inset-0 bg-primary", s.switchOn)} />
        <span
          className={cn(
            "absolute top-0.5 left-0.5 flex size-5 items-center justify-center rounded-full bg-white shadow",
            s.switchThumb,
          )}
        >
          {/* the check draws itself as the thumb arrives */}
          <DrawCheck scroll iconClassName="size-3 text-primary" />
        </span>
      </span>
    </div>
  )
}

export function Safety() {
  return (
    <section id="safety" aria-labelledby="safety-h" className="scroll-mt-16 bg-surface px-4 py-20 md:px-8 md:py-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHead
          id="safety-h"
          icon={<Shield className="size-4" />}
          overline={{ en: "Safety, built in", km: "សុវត្ថិភាពតាំងពីដើម" }}
          title={{ en: "You decide who sees you.", km: "អ្នកជាអ្នកសម្រេចថា នរណាឃើញអ្នក។" }}
          desc={{
            en: "Private accounts, close friends, quiet blocking and real people reviewing reports.",
            km: "គណនីឯកជន មិត្តជិតស្និទ្ធ ការប្លុកដោយស្ងាត់ៗ និងមនុស្សពិតៗពិនិត្យរបាយការណ៍។",
          }}
        />
        <ul className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 xl:grid-cols-3">
          {ITEMS.map((item, i) => (
            <li
              key={item.title.en}
              className={cn("rounded-[24px] border border-line bg-canvas/60 p-6", s.lift, s.reveal)}
              style={css({ "--i": i % 3 })}
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-[14px] bg-gold text-ink",
                  s.revealScale,
                )}
              >
                <item.icon className="size-[22px]" />
              </span>
              <h3 className="mt-4">
                <T
                  en={item.title.en}
                  km={item.title.km}
                  enClassName="text-title-l"
                  kmClassName="text-km-title font-bold"
                />
              </h3>
              <p className="mt-1.5 text-muted-foreground">
                <T en={item.text.en} km={item.text.km} enClassName="text-body-m" kmClassName="text-km-small" />
              </p>
              {item.toggle && <PrivateSwitch />}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
