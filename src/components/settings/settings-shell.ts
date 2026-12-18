/**
 * Settings frame, shared by the layout, the settings menu, the page wrapper and their skeletons, so the
 * loading state and the real page line up exactly (no layout shift on swap).
 *
 * Desktop: the menu is a plain column with a divider on its right, next to the app sidebar; the page
 * column sits in the remaining space. The menu's "Settings" heading and each page's title start at the
 * same height (same top padding, same 40px title row). Phones: one column (menu on /settings only).
 */
export const SETTINGS_LAYOUT = "flex flex-col gap-4 px-4 pt-4 pb-28 md:min-h-dvh md:flex-row md:gap-0 md:p-0"

export const SETTINGS_NAV =
  "w-full shrink-0 md:sticky md:top-0 md:block md:h-dvh md:w-[264px] md:overflow-y-auto md:border-r md:border-line md:bg-surface md:px-3 md:pt-7 md:pb-6"

export const SETTINGS_MAIN = "min-w-0 flex-1 md:px-8 md:pt-7 md:pb-16"

/** Width of a settings page's content */
export const SETTINGS_COLUMN = "mx-auto w-full max-w-[680px]"

/** Title row (menu heading and page titles): same height everywhere so they align */
export const SETTINGS_TITLE_ROW = "flex h-10 items-center gap-2"

/** Cards and rows */
export const SETTINGS_CARD = "scroll-mt-24 rounded-[20px] border border-line bg-surface px-5 py-4"
export const SETTINGS_ROW = "flex min-h-[52px] items-center gap-3.5 py-2.5"
