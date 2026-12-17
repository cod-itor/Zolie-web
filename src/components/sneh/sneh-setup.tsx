"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Check, Plus, Star, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { av, photo } from "@/mocks/users"

const PROMPTS = [
  "My perfect Sunday",
  "I’m weirdly good at",
  "Let’s go to",
  "Two truths and a lie",
  "The way to my heart is",
]

/** Sneh profile setup in 3 steps (Figma: Sneh · Setup · Photos / Prompts / Preferences). */
export function SnehSetup() {
  const router = useRouter()
  const params = useSearchParams()
  const [step, setStep] = useState(Math.min(3, Math.max(1, Number(params.get("step")) || 1)))
  const [photos, setPhotos] = useState([av("sreypich"), photo("kohrong-tree"), photo("amok-plate")])
  const [answers, setAnswers] = useState<Record<string, string>>({
    "My perfect Sunday": "ញ៉ាំបាយសាច់ជ្រូកនៅផ្សារ រួចជិះកង់តាមមាត់ទន្លេ 🚲",
  })
  const [showMe, setShowMe] = useState("Men")
  const [age, setAge] = useState([24, 32])
  const [distance, setDistance] = useState([25])
  const [looking, setLooking] = useState("Relationship")
  const titles = ["Add your photos", "Answer 3 prompts", "Who would you like to meet?"]
  const filled = Object.values(answers).filter((a) => a.trim()).length

  return (
    <div className="rounded-[32px] border border-line bg-surface p-5 shadow-sm md:p-8">
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={3}
        aria-label={`Step ${step} of 3`}
      >
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-pink" : "bg-subtle")} />
        ))}
      </div>
      <p className="mt-4 text-overline text-muted-foreground uppercase">Step {step} of 3</p>
      <h1 className="mt-1 text-h2">{titles[step - 1]}</h1>

      {step === 1 && (
        <>
          <p className="mt-2 text-body-s text-muted-foreground">
            Add 2 to 6 photos. Your first photo is the one people see first. Clear face, no group shots.
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => {
              const src = photos[i]
              return (
                <li key={i} className="relative aspect-[3/4] overflow-hidden rounded-[18px]">
                  {src ? (
                    <>
                      <Image src={src} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
                      <span
                        className={cn(
                          "absolute top-2 left-2 flex size-6 items-center justify-center rounded-full text-label-s",
                          i === 0 ? "bg-pink text-white" : "bg-white text-ink",
                        )}
                      >
                        {i === 0 ? <Star className="size-3 fill-current" /> : i + 1}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove photo ${i + 1}`}
                        onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                        className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPhotos((p) => [...p, photo(["beach", "temple-gold", "bamboo-road"][i % 3])])}
                      className="flex size-full flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-line-default bg-subtle text-label-s text-muted-foreground hover:border-primary"
                    >
                      <span className="flex size-9 items-center justify-center rounded-full bg-surface text-brand-text">
                        <Plus className="size-5" />
                      </span>
                      Add photo
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-caption text-faint">
            Drag to reorder · photos are checked for faces and age before they go live
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <p className="mt-2 text-body-s text-muted-foreground">
            Prompts give people something to talk about. Write in Khmer or English. {filled}/3 done.
          </p>
          <ul className="mt-5 flex flex-col gap-3">
            {PROMPTS.slice(0, 3).map((p) => (
              <li key={p} className="rounded-[18px] bg-subtle p-4">
                <label htmlFor={p} className="text-overline text-brand-text uppercase">
                  {p}
                </label>
                <Textarea
                  id={p}
                  rows={2}
                  maxLength={150}
                  value={answers[p] ?? ""}
                  onChange={(e) => setAnswers((a) => ({ ...a, [p]: e.target.value }))}
                  placeholder="Your answer…"
                  className="mt-1 min-h-0 border-0 bg-transparent px-0 py-1 font-khmer shadow-none focus-visible:shadow-none"
                />
              </li>
            ))}
          </ul>
        </>
      )}

      {step === 3 && (
        <div className="mt-5 flex flex-col gap-6">
          <Choice label="Show me" value={showMe} onChange={setShowMe} options={["Women", "Men", "Everyone"]} />
          <div>
            <div className="flex justify-between text-label-m">
              <span>Age range</span>
              <span className="text-brand-text">
                {age[0]} – {age[1]}
              </span>
            </div>
            <Slider
              className="mt-4"
              min={18}
              max={60}
              step={1}
              value={age}
              onValueChange={setAge}
              aria-label="Age range"
            />
          </div>
          <div>
            <div className="flex justify-between text-label-m">
              <span>Distance</span>
              <span className="text-brand-text">Up to {distance[0]} km</span>
            </div>
            <Slider
              className="mt-4"
              min={2}
              max={100}
              step={1}
              value={distance}
              onValueChange={setDistance}
              aria-label="Distance"
            />
            <p className="mt-2 text-caption text-faint">Others only ever see a range like “2–5 km away”.</p>
          </div>
          <Choice
            label="Looking for"
            value={looking}
            onChange={setLooking}
            options={["Relationship", "Something casual", "New friends", "Not sure yet"]}
          />
        </div>
      )}

      <div className="mt-8 flex justify-end gap-2">
        <Button variant="outline" onClick={() => (step === 1 ? router.push("/sneh") : setStep(step - 1))}>
          Back
        </Button>
        {step < 3 ? (
          <Button
            onClick={() => setStep(step + 1)}
            disabled={(step === 1 && photos.length < 2) || (step === 2 && filled < 1)}
          >
            Next: {step === 1 ? "prompts" : "preferences"} <ArrowRight />
          </Button>
        ) : (
          <Button onClick={() => (toast.success("Your Sneh profile is ready 💜"), router.push("/sneh"))}>
            <Check /> Start seeing picks
          </Button>
        )}
      </div>
    </div>
  )
}

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-label-m">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full border px-4 text-label-m",
              value === o ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
            )}
          >
            {o} {value === o && <Check className="size-4" />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
