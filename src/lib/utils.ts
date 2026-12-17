import { createCn } from "cn/config"

/**
 * `cn` (clsx + Tailwind merge) taught about Zolie's custom type scale and shadows,
 * so e.g. `text-label-m text-white` keeps both classes instead of treating the
 * size token as a color.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-xl",
            "display-l",
            "h1",
            "h2",
            "h3",
            "title-l",
            "title-m",
            "title-s",
            "body-l",
            "body-m",
            "body-s",
            "label-l",
            "label-m",
            "label-s",
            "caption",
            "overline",
            "stat",
            "km-display",
            "km-title",
            "km-body",
            "km-small",
            "km-label",
          ],
        },
      ],
      shadow: [{ shadow: ["brand", "focus"] }],
    },
  },
})
