"use client"

import { ThemeProvider } from "next-themes"
import { SWRConfig } from "swr"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { swrDefaults } from "@/lib/api/hooks"
import { SessionProvider } from "@/lib/auth/session"
import { LocaleProvider } from "@/lib/i18n/locale"
import { RealtimeProvider } from "@/lib/realtime/realtime"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SWRConfig value={swrDefaults}>
        <LocaleProvider>
          <SessionProvider>
            <RealtimeProvider>
              <TooltipProvider delayDuration={300}>
                {children}
                <Toaster position="bottom-center" richColors closeButton />
              </TooltipProvider>
            </RealtimeProvider>
          </SessionProvider>
        </LocaleProvider>
      </SWRConfig>
    </ThemeProvider>
  )
}
