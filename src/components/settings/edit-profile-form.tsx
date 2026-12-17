"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { AtSign, Camera, Globe, Link as LinkIcon, MapPin, Plus, X } from "lucide-react"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { TextField } from "@/components/auth/fields"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { ProfileResponse } from "@/types/api"

const schema = z.object({
  displayName: z.string().trim().min(1, "Add your name").max(40),
  khmerName: z.string().max(40).optional(),
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .regex(/^[a-z0-9._]+$/, "Lowercase letters, numbers, dots and underscores only"),
  bio: z.string().max(150, "Keep it under 150 characters"),
  website: z.string().max(80).optional(),
  location: z.string().max(40).optional(),
})

/** Edit profile (Figma: Edit profile · Desktop / Mobile). */
export function EditProfileForm({ profile }: { profile: ProfileResponse }) {
  const router = useRouter()
  const [places, setPlaces] = useState(profile.highlights.map((h) => h.title))
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName: profile.displayName,
      khmerName: profile.khmerName,
      username: profile.username,
      bio: profile.bio,
      website: profile.website,
      location: profile.location,
    },
  })
  const [bio = "", username] = useWatch({ control, name: ["bio", "username"] })
  return (
    <form
      noValidate
      onSubmit={handleSubmit(async () => {
        toast.success("Profile saved")
        router.push(`/u/${profile.username}`)
      })}
      className="overflow-hidden rounded-[28px] border border-line bg-surface"
    >
      <div className="relative aspect-[4/1] bg-subtle">
        {profile.coverUrl && <Image src={profile.coverUrl} alt="" fill sizes="640px" className="object-cover" />}
        <Button type="button" variant="glass" size="sm" className="absolute right-3 bottom-3 bg-black/45">
          <Camera /> Change cover
        </Button>
      </div>
      <div className="flex flex-col gap-5 p-5 md:p-6">
        <div className="-mt-16 flex items-end gap-3">
          <span className="relative">
            <UserAvatar src={profile.avatarUrl} alt="Your photo" size={96} className="border-4 border-surface" />
            <button
              type="button"
              aria-label="Change photo"
              className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-primary text-white"
            >
              <Camera className="size-4" />
            </button>
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Display name" error={errors.displayName?.message} {...register("displayName")} />
          <TextField
            label="Khmer name (optional)"
            lang="km"
            className="[&_input]:font-khmer"
            {...register("khmerName")}
          />
        </div>
        <TextField
          label="Username"
          icon={AtSign}
          hint={`zolie.app/${username}`}
          error={errors.username?.message}
          {...register("username")}
        />
        <div className="flex flex-col gap-2">
          <label htmlFor="bio" className="text-label-m">
            Bio
          </label>
          <Textarea id="bio" rows={3} aria-invalid={!!errors.bio} className="bg-subtle" {...register("bio")} />
          <p className={`text-right text-caption ${bio.length > 150 ? "text-danger" : "text-faint"}`}>
            {bio.length} / 150
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Website" icon={LinkIcon} {...register("website")} />
          <TextField label="Location" icon={MapPin} {...register("location")} />
        </div>
        <fieldset>
          <legend className="mb-2 text-label-m">Favourite places</legend>
          <ul className="flex flex-wrap gap-2">
            {places.map((p) => (
              <li key={p} className="flex h-9 items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-m">
                <MapPin className="size-3.5" /> {p}
                <button
                  type="button"
                  aria-label={`Remove ${p}`}
                  onClick={() => setPlaces((a) => a.filter((x) => x !== p))}
                  className="flex size-6 items-center justify-center rounded-full hover:bg-pressed"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
            {places.length < 6 && (
              <li>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={() => setPlaces((a) => [...a, "Kep"])}
                >
                  <Plus /> Add place
                </Button>
              </li>
            )}
          </ul>
        </fieldset>
        <p className="flex items-center gap-2 text-caption text-faint">
          <Globe className="size-4" /> Your profile is visible to followers only — change this in Privacy.
        </p>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || (!isDirty && places.length === profile.highlights.length)}>
            Save changes
          </Button>
        </div>
      </div>
    </form>
  )
}
