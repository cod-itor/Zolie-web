import Image from "next/image"
import {
  BarChart3,
  Calendar,
  Check,
  Images,
  MapPin,
  MessageSquareText,
  Mic,
  Play,
  Plus,
  SquarePlay,
  Star,
  Type,
  Image as ImageIcon,
  House,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { photo } from "./assets"
import { AvatarFan } from "./craft"
import s from "./landing.module.css"
import { Avatar, ReactionBar, Wave } from "./stage"
import { T } from "./t"
import { css, SectionHead } from "./ui"

type Copy = { en: string; km: string }

function Card({
  id,
  i = 0,
  tone = "surface",
  kicker,
  icon: Icon,
  title,
  desc,
  className,
  narrowText,
  children,
}: {
  id: string
  i?: number
  /** keep the heading and intro in the left column (the visual sits to the right) */
  narrowText?: boolean
  tone?: "surface" | "ink"
  kicker: Copy
  icon: typeof House
  title: Copy
  desc: Copy
  className?: string
  children: React.ReactNode
}) {
  const dark = tone === "ink"
  return (
    <article
      id={id}
      aria-labelledby={`${id}-h`}
      className={cn(
        "relative flex scroll-mt-24 flex-col overflow-hidden rounded-[28px] p-6 md:p-7",
        dark ? "bg-ink-raised text-white" : "border border-line bg-surface",
        s.lift,
        s.reveal,
        className,
      )}
      style={css({ "--i": i })}
    >
      <p
        className={cn(
          "flex items-center gap-1.5 text-overline uppercase",
          dark ? "text-gold-light" : "text-brand-text",
        )}
      >
        <Icon className="size-4" />
        <T en={kicker.en} km={kicker.km} kmClassName="text-[13px] tracking-normal normal-case leading-[1.6]" />
      </p>
      <h3 id={`${id}-h`} className={cn("mt-2.5 max-w-[420px]", narrowText && "md:max-w-[40%]")}>
        <T en={title.en} km={title.km} enClassName="block text-h3" kmClassName="block text-km-title font-bold" />
      </h3>
      <p
        className={cn(
          "mt-2 max-w-[420px]",
          narrowText && "md:max-w-[40%]",
          dark ? "text-white/75" : "text-muted-foreground",
        )}
      >
        <T en={desc.en} km={desc.km} enClassName="text-body-m" kmClassName="text-km-small" />
      </p>
      <div className="relative mt-6 flex-1" aria-hidden="true">
        {children}
      </div>
    </article>
  )
}

const POST_TYPES = [
  { icon: ImageIcon, en: "Photo", km: "រូបថត" },
  { icon: Images, en: "Carousel", km: "រូបច្រើន" },
  { icon: BarChart3, en: "Poll", km: "ស្ទង់មតិ" },
  { icon: Mic, en: "Audio", km: "សំឡេង" },
  { icon: Type, en: "Text", km: "អត្ថបទ" },
]

function FeedVisual() {
  return (
    <div className="flex h-full flex-col gap-5 md:flex-row md:items-end">
      <div className="flex flex-col gap-3 md:w-[44%]">
        <ul className="flex flex-wrap gap-2">
          {POST_TYPES.map((p, i) => (
            <li
              key={p.en}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full border border-line bg-subtle px-3 text-label-m text-foreground",
                s.revealScale,
              )}
              style={css({ "--i": i })}
            >
              <p.icon className="size-4 text-brand-text" />
              <T en={p.en} km={p.km} kmClassName="leading-none" />
            </li>
          ))}
        </ul>
        <ReactionBar className="mt-1 w-fit max-w-full origin-left scale-[0.86] border border-line sm:scale-100" />
        <p className="text-body-s text-muted-foreground">
          <T en="🙏 is a proper sampeah." km="🙏 គឺជាការសំពះ។" kmClassName="text-km-small" />
        </p>
      </div>
      <div className="relative min-h-[350px] flex-1 md:min-h-[260px]">
        <div
          className={cn("absolute inset-x-0 top-0 md:-top-24 xl:-top-36", s.parallax)}
          style={css({ "--from": "30px", "--to": "-30px" })}
        >
          <div className="mx-auto w-full max-w-[340px] rotate-[-3deg] overflow-hidden rounded-[22px] border border-line bg-surface shadow-lg">
            <div className="flex items-center gap-2 p-3">
              <Avatar name="dara" size={34} />
              <div className="leading-tight">
                <p className="text-title-s">Dara Pich</p>
                <p className="flex items-center gap-1 text-caption text-faint">
                  <MapPin className="size-3" /> <T en="Siem Reap · 2h" km="សៀមរាប · ២ម៉ោង" kmClassName="leading-[1.5]" />
                </p>
              </div>
            </div>
            <p lang="km" className="px-3 pb-2 font-khmer text-[13px] leading-[1.7]">
              ព្រះអាទិត្យរះនៅអង្គរវត្តព្រឹកនេះ ស្អាតណាស់ 🌅
            </p>
            <div className="relative aspect-[4/3]">
              <Image src={photo("angkor-sunset")} alt="" fill sizes="340px" className="object-cover" />
            </div>
            <div className="flex items-center gap-2 px-3 py-2.5 text-caption text-muted-foreground">
              <span className="text-[15px]">🙏💜🔥</span>
              <T en="Reacted by malis.m and friends" km="malis.m និងមិត្តភក្តិបានប្រតិកម្ម" kmClassName="leading-[1.5]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ClipsVisual() {
  const clips = [
    { img: "kohrong-tree", rot: "-rotate-6", from: "40px", to: "-20px" },
    { img: "kuyteav", rot: "mt-8 -ml-4 rotate-[5deg]", from: "10px", to: "-50px" },
  ]
  return (
    <div className="flex min-h-[280px] items-start justify-center pt-2">
      {clips.map((c, i) => (
        <div key={c.img} className={s.parallax} style={css({ "--from": c.from, "--to": c.to })}>
          <div className={cn("relative h-[260px] w-[146px] overflow-hidden rounded-[20px] shadow-lg", c.rot)}>
            <Image src={photo(c.img)} alt="" fill sizes="146px" className="object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(0_0_0/0.55))]" />
            <span className="absolute inset-0 m-auto flex size-11 items-center justify-center rounded-full bg-white/25">
              <Play className="size-5 fill-white text-white" />
            </span>
            <span className="absolute inset-x-2.5 bottom-3 h-[3px] overflow-hidden rounded-full bg-white/30">
              <span
                className={cn("block h-full w-full bg-white", s.progress)}
                style={css({ "--pdur": i ? "7s" : "5s", "--pdelay": i ? "-3s" : "0s" })}
              />
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

function StoriesVisual() {
  const people = [
    ["sreypich", "You", "អ្នក"],
    ["dara", "dara", "dara"],
    ["malis", "malis", "malis"],
    ["visal", "visal", "visal"],
  ] as const
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex gap-3">
        {people.map(([n, en, km], i) => (
          <li key={n} className="flex w-[60px] flex-col items-center gap-1">
            <span className="relative flex size-[58px] items-center justify-center">
              {i > 0 && (
                <span
                  className={cn(
                    "absolute inset-0 rounded-full",
                    i === 2
                      ? "bg-[conic-gradient(#26de69,#0ea5a4,#26de69)]"
                      : "bg-[conic-gradient(#f5a524,#f43f6e,#7b2ff2,#f5a524)]",
                    i === 1 && s.ring,
                  )}
                />
              )}
              <span className="relative rounded-full bg-surface p-[2.5px]">
                <Avatar name={n} size={48} />
              </span>
              {i === 0 && (
                <span className="absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
                  <Plus className="size-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="w-full truncate text-center text-caption">
              <T en={en} km={km} kmClassName="leading-[1.5]" />
            </span>
          </li>
        ))}
      </ul>
      <div className={cn("w-full max-w-[290px] rounded-[20px] bg-primary/35 p-[1.5px] shadow-md", s.revealScale)}>
        <div className="rounded-[18px] bg-surface p-3.5">
          <p className="text-title-s">
            <T en="How spicy was the crab? 🦀" km="ក្តាមហឹរប៉ុណ្ណា? 🦀" kmClassName="text-km-small font-semibold" />
          </p>
          <div className="relative mt-3 h-2 rounded-full bg-[linear-gradient(90deg,#ffdb8c,#f5a524,#f43f6e)]">
            <span
              className={cn("absolute -top-3 left-0 text-[24px] leading-none", s.slide)}
              style={css({ "--slide-x": "190px" })}
            >
              🌶️
            </span>
          </div>
        </div>
      </div>
      <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
        <span className="size-2.5 rounded-full bg-[#26de69]" />
        <T en="Green ring = close friends only" km="រង្វង់បៃតង = សម្រាប់មិត្តជិតស្និទ្ធប៉ុណ្ណោះ" kmClassName="leading-[1.5]" />
      </p>
    </div>
  )
}

function ChatsVisual() {
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1 flex items-center gap-2">
        <AvatarFan
          size={28}
          people={[
            { name: "sophea", en: "Sophea", km: "សុភា" },
            { name: "bopha", en: "Bopha", km: "បុប្ផា" },
            { name: "nary", en: "Nary", km: "ណារី" },
          ]}
        />
        <span className="text-title-s">
          <T en="Family 🏡" km="គ្រួសារ 🏡" kmClassName="text-km-small font-semibold" />
        </span>
      </div>
      <p
        lang="km"
        className={cn(
          "max-w-[85%] self-start rounded-[18px] rounded-bl-[6px] bg-subtle px-3.5 py-2 font-khmer text-[14px] leading-[1.7]",
          s.reveal,
        )}
      >
        ញ៉ាំបាយហើយឬនៅ? 😄
      </p>
      <p
        className={cn(
          "max-w-[85%] self-end rounded-[18px] rounded-br-[6px] bg-primary px-3.5 py-2 text-body-m text-white",
          s.reveal,
        )}
        style={css({ "--i": 1 })}
      >
        Not yet! Banh chok? 🍜
      </p>
      <div
        className={cn(
          "flex w-[190px] items-center gap-2.5 self-start rounded-[18px] rounded-bl-[6px] bg-subtle px-3 py-2.5",
          s.reveal,
        )}
        style={css({ "--i": 2 })}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Play className="size-3.5 fill-current" />
        </span>
        <Wave className="h-5 flex-1" color="bg-primary" />
        <span className="text-caption text-faint">0:24</span>
      </div>
      <span className="flex h-8 w-fit items-center gap-1 rounded-full bg-subtle px-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("size-1.5 rounded-full bg-faint", s.dot)} style={css({ "--i": i })} />
        ))}
      </span>
    </div>
  )
}

function EventsVisual() {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[320px] overflow-hidden rounded-[22px] border border-line bg-surface shadow-md",
        s.revealScale,
      )}
    >
      <div className="relative aspect-[16/9]">
        <Image src={photo("royal-palace")} alt="" fill sizes="320px" className="object-cover" />
        <span className="absolute top-3 left-3 flex flex-col items-center rounded-[12px] bg-white px-2.5 py-1 text-ink shadow">
          <span className="text-[10px] font-bold text-pink">
            <T en="SAT" km="សៅរ៍" kmClassName="leading-[1.4]" />
          </span>
          <span className="text-[18px] leading-5 font-extrabold">
            <T en="21" km="២១" />
          </span>
        </span>
      </div>
      <div className="p-3.5">
        <p className="text-title-s">
          <T en="Water Festival Night Market" km="ផ្សាររាត្រីបុណ្យអុំទូក" kmClassName="text-km-small font-semibold" />
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-caption text-faint">
          <MapPin className="size-3" />
          <T en="Sisowath Quay · Phnom Penh" km="មាត់ទន្លេស៊ីសុវត្ថិ · ភ្នំពេញ" kmClassName="leading-[1.5]" />
        </p>
        <div className="mt-3 flex items-center gap-2">
          <AvatarFan
            size={24}
            people={[
              { name: "dara", en: "Dara", km: "ដារ៉ា" },
              { name: "malis", en: "Malis", km: "ម៉ាលីស" },
              { name: "visal", en: "Visal", km: "វិសាល" },
            ]}
          />
          <span className="text-caption text-muted-foreground">
            <T en="Friends are going" km="មិត្តភក្តិនឹងទៅ" kmClassName="leading-[1.5]" />
          </span>
          <span className="ml-auto flex h-8 items-center gap-1 rounded-full bg-primary px-3 text-label-s text-white">
            <Check className="size-3.5" strokeWidth={3} />
            <T en="Going" km="នឹងទៅ" kmClassName="leading-none" />
          </span>
        </div>
      </div>
    </div>
  )
}

export function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-h"
      data-loop-scope
      className="scroll-mt-16 bg-canvas px-4 py-20 md:px-8 md:py-28"
    >
      <div className="mx-auto max-w-[1240px]">
        <SectionHead
          id="features-h"
          overline={{ en: "Everything in one account", km: "អ្វីៗទាំងអស់ក្នុងគណនីតែមួយ" }}
          title={{
            en: "Built for how Cambodia shares, chats and goes out.",
            km: "បង្កើតឡើងសម្រាប់របៀបដែលកម្ពុជាចែករំលែក ជជែក និងដើរលេង។",
          }}
          desc={{
            en: "No more jumping between five apps. Post, watch, chat and plan your weekend in one place, in the language you think in.",
            km: "លែងលោតពីកម្មវិធីមួយទៅកម្មវិធីមួយទៀតហើយ។ បង្ហោះ មើល ជជែក និងរៀបចំចុងសប្តាហ៍នៅកន្លែងតែមួយ ជាភាសាដែលអ្នកគិត។",
          }}
        />

        <div className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2 xl:grid-cols-3">
          <Card
            id="feed"
            narrowText
            className="md:col-span-2 xl:min-h-[440px]"
            kicker={{ en: "Feed", km: "ព័ត៌មាន" }}
            icon={House}
            title={{ en: "Share the moment, your way", km: "ចែករំលែកពេលវេលា តាមរបៀបរបស់អ្នក" }}
            desc={{
              en: "Photos, carousels, polls, audio and colourful text posts, with seven reactions.",
              km: "រូបថត រូបច្រើន ការស្ទង់មតិ សំឡេង និងអត្ថបទពណ៌ៗ ជាមួយប្រតិកម្មប្រាំពីរ។",
            }}
          >
            <FeedVisual />
          </Card>
          <Card
            id="clips"
            i={1}
            tone="ink"
            kicker={{ en: "Clips", km: "ក្លីប" }}
            icon={SquarePlay}
            title={{ en: "Clips up to 90 seconds", km: "ក្លីបរហូតដល់ ៩០ វិនាទី" }}
            desc={{
              en: "Swipe through what’s happening in your city and reuse sounds you love.",
              km: "អូសមើលអ្វីដែលកំពុងកើតឡើងក្នុងទីក្រុងរបស់អ្នក ហើយប្រើសំឡេងដែលអ្នកចូលចិត្តម្តងទៀត។",
            }}
          >
            <ClipsVisual />
          </Card>
          <Card
            id="stories"
            kicker={{ en: "Stories", km: "រឿង" }}
            icon={Star}
            title={{ en: "24-hour stories", km: "រឿង ២៤ ម៉ោង" }}
            desc={{
              en: "Ask a question, add an emoji slider or count down to the boat races.",
              km: "សួរសំណួរ បន្ថែមរង្វាស់អារម្មណ៍ ឬរាប់ថយក្រោយដល់ការប្រណាំងទូក។",
            }}
          >
            <StoriesVisual />
          </Card>
          <Card
            id="chats"
            i={1}
            kicker={{ en: "Messages", km: "សារ" }}
            icon={MessageSquareText}
            title={{ en: "Chats and group chats", km: "ការជជែក និងការជជែកជាក្រុម" }}
            desc={{
              en: "Voice notes, photos, shared posts and group chats for the whole family.",
              km: "សារជាសំឡេង រូបថត ការចែករំលែកប្រកាស និងក្រុមជជែកសម្រាប់គ្រួសារទាំងមូល។",
            }}
          >
            <ChatsVisual />
          </Card>
          <Card
            id="events"
            i={2}
            kicker={{ en: "Events", km: "ព្រឹត្តិការណ៍" }}
            icon={Calendar}
            title={{ en: "What’s on this weekend", km: "មានអ្វីនៅចុងសប្តាហ៍នេះ" }}
            desc={{
              en: "Festivals, night markets and gigs near you. See which friends are going.",
              km: "ពិធីបុណ្យ ផ្សាររាត្រី និងការប្រគុំតន្ត្រីនៅជិតអ្នក។ មើលថាមិត្តណាខ្លះនឹងទៅ។",
            }}
          >
            <EventsVisual />
          </Card>
        </div>
      </div>
    </section>
  )
}
