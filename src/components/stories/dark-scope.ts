/**
 * Dark tokens for a nested dark surface (the ink stage). globals.css resolves the shadcn semantic
 * variables (--foreground, --card, ...) once at :root, so a nested `.dark` only flips the --zo-* tokens;
 * re-declaring the semantic ones here makes them resolve against the dark values inside the subtree.
 * Use together with className="dark":  <div className="dark" style={DARK_SCOPE}>
 */
export const DARK_SCOPE = {
  "--background": "var(--zo-bg-canvas)",
  "--foreground": "var(--zo-text-primary)",
  "--card": "var(--zo-bg-surface)",
  "--card-foreground": "var(--zo-text-primary)",
  "--popover": "var(--zo-bg-surface-raised)",
  "--popover-foreground": "var(--zo-text-primary)",
  "--primary": "var(--zo-brand-primary)",
  "--primary-foreground": "var(--zo-brand-on-primary)",
  "--secondary": "var(--zo-brand-soft)",
  "--secondary-foreground": "var(--zo-brand-on-soft)",
  "--muted": "var(--zo-bg-subtle)",
  "--muted-foreground": "var(--zo-text-secondary)",
  "--accent": "var(--zo-bg-subtle)",
  "--accent-foreground": "var(--zo-text-primary)",
  "--destructive": "var(--zo-status-danger)",
  "--border": "var(--zo-border-subtle)",
  "--input": "var(--zo-border-default)",
  "--ring": "var(--zo-border-focus)",
  "--chart-1": "var(--zo-brand-primary)",
  "--chart-2": "var(--zo-accent-pink)",
  "--chart-3": "var(--zo-accent-sun)",
  "--chart-4": "var(--zo-accent-mekong)",
  "--chart-5": "var(--zo-status-verified)",
  "--sidebar": "var(--zo-bg-surface)",
  "--sidebar-foreground": "var(--zo-text-primary)",
  "--sidebar-primary": "var(--zo-brand-primary)",
  "--sidebar-primary-foreground": "var(--zo-brand-on-primary)",
  "--sidebar-accent": "var(--zo-brand-soft)",
  "--sidebar-accent-foreground": "var(--zo-brand-on-soft)",
  "--sidebar-border": "var(--zo-border-subtle)",
  "--sidebar-ring": "var(--zo-border-focus)",
} as React.CSSProperties
