"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeft, Calendar, Check, Clock, Eye, Globe, ImagePlus, MapPin, Users } from "lucide-react"
import Link from "next/link"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { TextField } from "@/components/auth/fields"
import { AvatarStack } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { av, photo } from "@/mocks/users"

const CATS = [
  ["🎉", "Festival"],
  ["🎵", "Music"],
  ["🍜", "Food"],
  ["🏸", "Sports"],
  ["🛍️", "Market"],
  ["🤝", "Community"],
  ["✨", "Other"],
]
const PLACES = ["Russian Market (Phsar Toul Tom Poung)", "Sisowath Quay", "Central Market", "Koh Pich", "Wat Phnom"]

const schema = z.object({
  name: z.string().trim().min(3, "Give your event a name (3+ characters)").max(80),
  venue: z.string().max(120).optional(),
  description: z.string().trim().min(10, "Tell people what to expect (10+ characters)").max(2000),
  price: z.string().max(60).optional(),
})

/** Host an event form with live preview (Figma: Host event · Desktop / Mobile). */
export function HostEventForm() {
  const router = useRouter()
  const [cat, setCat] = useState("Food")
  const [place, setPlace] = useState(PLACES[0])
  const [free, setFree] = useState(false)
  const [visibility, setVisibility] = useState<"public" | "followers">("public")
  const [cover, setCover] = useState(photo("market-umbrellas"))
  const fileRef = useRef<HTMLInputElement>(null)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "Russian Market Food Crawl",
      venue: "Meet at the east entrance, by the juice stalls",
      description:
        "We’ll try 8 stalls in 3 hours: num banh chok, bai sach chrouk, fried crickets for the brave 🦗, and iced coffee to finish.",
      price: "$12 · includes all tastings",
    },
  })
  const [name, price] = useWatch({ control, name: ["name", "price"] })
  const shortPlace = place.split(" (")[0]

  const submit = handleSubmit(async () => {
    toast.success("Your event is live 🎉", { description: "We’ll let your followers know." })
    router.push("/events")
  })

  return (
    <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
      <form onSubmit={submit} noValidate className="min-w-0 flex-1">
        <div className="mb-5 flex items-center gap-3">
          <Link
            href="/events"
            aria-label="Back to events"
            className="hidden size-10 items-center justify-center rounded-full hover:bg-subtle md:flex"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-h2">Host an event</h1>
          <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => toast("Draft saved")}>
            Save draft
          </Button>
        </div>
        <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative aspect-[16/6] overflow-hidden rounded-[20px] outline-none focus-visible:shadow-focus"
          >
            {cover.startsWith("blob:") ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={cover} alt="" className="size-full object-cover" />
              </>
            ) : (
              <Image src={cover} alt="" fill sizes="600px" className="object-cover" />
            )}
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/35 text-label-m text-white opacity-90 transition-opacity group-hover:opacity-100">
              <ImagePlus className="size-6" /> Change cover · 16:9 works best
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Event cover"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setCover(URL.createObjectURL(f))
            }}
          />
          <TextField label="Event name" error={errors.name?.message} {...register("name")} />
          <fieldset>
            <legend className="mb-2 text-label-m">Category</legend>
            <div className="flex flex-wrap gap-2">
              {CATS.map(([e, l]) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={cat === l}
                  onClick={() => setCat(l)}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full border px-4 text-label-m",
                    cat === l ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
                  )}
                >
                  <span aria-hidden="true">{e}</span> {l} {cat === l && <Check className="size-4" />}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Starts"
              name="starts"
              type="datetime-local"
              icon={Calendar}
              defaultValue="2026-11-28T17:00"
            />
            <TextField label="Ends" name="ends" type="datetime-local" icon={Clock} defaultValue="2026-11-28T20:00" />
          </div>
          <div className="flex flex-col gap-2">
            <span id="place-label" className="text-label-m">
              Place
            </span>
            <Select value={place} onValueChange={setPlace}>
              <SelectTrigger
                aria-labelledby="place-label"
                className="h-12 w-full rounded-md border-line bg-subtle px-4 text-body-l"
              >
                <MapPin className="size-5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLACES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-caption text-faint">Pick from places so it shows on the place page</p>
          </div>
          <TextField label="Venue details (optional)" {...register("venue")} />
          <div className="flex flex-col gap-2">
            <label htmlFor="description" className="text-label-m">
              Description
            </label>
            <Textarea
              id="description"
              rows={4}
              aria-invalid={!!errors.description}
              className="bg-subtle"
              {...register("description")}
            />
            {errors.description && (
              <p role="alert" className="text-caption text-danger">
                {errors.description.message}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <label className="flex items-center justify-between gap-3 rounded-[14px] bg-subtle px-4 py-3">
              <span>
                <span className="block text-title-s">Free event</span>
                <span className="block text-caption text-faint">Turn off to add a price note</span>
              </span>
              <Switch checked={free} onCheckedChange={setFree} />
            </label>
            {!free && <TextField label="Price note" {...register("price")} />}
          </div>
          <fieldset>
            <legend className="mb-2 text-label-m">Who can see it</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["public", "Public", Globe],
                  ["followers", "Followers", Users],
                ] as const
              ).map(([v, l, Icon]) => (
                <label
                  key={v}
                  className={cn(
                    "flex h-12 cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 text-title-s has-focus-visible:shadow-focus",
                    visibility === v ? "border-primary bg-brand-soft" : "border-line-default",
                  )}
                >
                  <Icon className="size-5" /> {l}
                  <input
                    type="radio"
                    name="visibility"
                    value={v}
                    checked={visibility === v}
                    onChange={() => setVisibility(v)}
                    className="ml-auto size-5 accent-[var(--zo-brand-primary)]"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between text-body-m">
            Show guest list to everyone <Switch defaultChecked />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById("event-preview")?.scrollIntoView({ behavior: "smooth" })}
          >
            <Eye /> Preview
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <Check /> Publish event
          </Button>
        </div>
      </form>

      <aside id="event-preview" aria-label="Preview" className="w-full xl:sticky xl:top-7 xl:w-[300px]">
        <h2 className="mb-3 text-title-m">Preview</h2>
        <div className="rounded-[24px] border border-line bg-surface p-2 pb-3">
          <div className="relative aspect-[253/143] overflow-hidden rounded-[18px]">
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={cover} alt="" className="size-full object-cover" />
            </>
            <span className="absolute top-2.5 left-2.5 flex w-11 flex-col items-center rounded-[12px] bg-white py-1 leading-none text-ink">
              <span className="text-[10px] font-bold tracking-[0.08em] text-brand">NOV</span>
              <span className="text-[19px] leading-6 font-extrabold">28</span>
            </span>
            <span className="absolute top-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white">
              {cat}
            </span>
          </div>
          <div className="flex flex-col gap-1.5 px-1.5 pt-3">
            <p className="text-title-l">{name || "Your event name"}</p>
            <p className="flex items-center gap-2 text-body-s text-muted-foreground">
              <Clock className="size-3.5" /> Sat 28 Nov · 5:00 PM – 8:00 PM
            </p>
            <p className="flex items-center gap-2 text-body-s text-muted-foreground">
              <MapPin className="size-3.5" /> {shortPlace} · {free ? "Free" : (price || "").split(" ")[0]}
            </p>
            <p className="flex items-center gap-2 text-body-s text-muted-foreground">
              <AvatarStack srcs={[av("dara"), av("malis"), av("visal")]} size={22} /> Be the first to RSVP
            </p>
          </div>
        </div>
        <section className="mt-4 rounded-[20px] bg-subtle p-4 text-body-s text-muted-foreground">
          <h3 className="text-title-s text-foreground">Tips for a great event</h3>
          <ul className="mt-2 list-disc pl-4">
            <li>A bright cover photo gets 2× more RSVPs</li>
            <li>Add the exact meeting point</li>
            <li>Write the price clearly, even if it’s free</li>
          </ul>
        </section>
      </aside>
    </div>
  )
}
