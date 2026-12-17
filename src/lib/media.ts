/** True for API media (presigned https URLs) — those skip the Next image optimizer. */
export const isRemote = (src: string) => /^https?:\/\//.test(src)
