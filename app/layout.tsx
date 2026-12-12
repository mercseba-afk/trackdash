import { isRacingStudioEnabled, isRacingStudioPreview } from "@/lib/racing-studio"
import { RacingStudioProvider } from "@/components/racing-studio/context"
import { Analytics } from "@vercel/analytics/next"
import type { Metadata, Viewport } from "next"
import { cookies, headers } from "next/headers"
import { Instrument_Sans, JetBrains_Mono } from "next/font/google"
import "./globals.css"
import "./racing-studio.css"
import { ThemeProvider } from "@/components/theme-provider"
import { I18nBootstrap } from "@/components/i18n-bootstrap"
import { PwaInstallManager } from "@/components/pwa-install-manager"
import { CatalogAnalytics } from "@/components/catalog-analytics"
import { PageViewTracker } from "@/components/page-view-tracker"
import { ScrollRevealController } from "@/components/scroll-reveal-controller"
import { SESSION_PRESENT_HEADER } from "@/lib/auth/session-header"
import { StoreProvider } from "@/lib/store"
import { I18nProvider, type AppLocale } from "@/lib/i18n"
import { MarketSignalsProvider } from "@/lib/market/context"
import { getCachedPublicMarketSignalMap } from "@/lib/market/public-cached"
import type { ReleaseMarketSignalMap } from "@/lib/market/view-types"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { isCatalogOnlyPreview } from "@/lib/catalog-preview"

const trackDashSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-trackdash-sans" })
const trackDashMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-trackdash-mono" })

const pwaPromptCaptureScript = `
(() => {
  if (window.__trackdashPwaPromptCaptureInstalled) return;
  window.__trackdashPwaPromptCaptureInstalled = true;

  const emit = (name) => window.dispatchEvent(new Event(name));

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    window.__trackdashInstallPrompt = event;
    emit("trackdash:pwa-available");
    emit("trackdash:pwa-state-change");
  });

  window.addEventListener("appinstalled", () => {
    window.__trackdashInstallPrompt = null;
    emit("trackdash:pwa-installed");
    emit("trackdash:pwa-state-change");
  });
})();
`

export const metadata: Metadata = {
  metadataBase: new URL("https://trackdash.it"),
  title: "TrackDash — Mini 4WD Collection & Market Values",
  description:
    "Identify the exact Mini 4WD Release, check market values and completed sales, organize your collection and discover models, variants and availability.",
  generator: "TrackDash",
  applicationName: "TrackDash",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "3z2DJkcQQWjzi6miIPmzV0FkuQUMHzXcFnAN5PgS1sc",
  },
  icons: {
    icon: [
      { url: "/pwa/mark?size=32", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/pwa/icon-v7.png", type: "image/png", sizes: "512x512" }],
  },
  appleWebApp: {
    capable: true,
    title: "TrackDash",
    statusBarStyle: "default",
  },
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8fafc",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  if (isCatalogOnlyPreview()) {
    // Keep route rendering request-bound, as in the ordinary layout. Other
    // app pages require providers and are deliberately blocked by Proxy here.
    const locale = (await cookies()).get("trackdash.locale")?.value === "en" ? "en" : "it"
    return (
      <html lang={locale} className="light bg-background">
        <body className={`${trackDashSans.variable} ${trackDashMono.variable} font-sans antialiased`}>{children}</body>
      </html>
    )
  }

  const preview = isRacingStudioPreview()
  const racingStudio = isRacingStudioEnabled()
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const initiallySignedIn = !preview && requestHeaders.get(SESSION_PRESENT_HEADER) === "1"
  const cookieLocale = cookieStore.get("trackdash.locale")?.value
  const hasLocaleCookie = cookieLocale === "en" || cookieLocale === "it"
  const initialLocale: AppLocale = cookieLocale === "it" ? "it" : "en"
  let initialMarketSignals: ReleaseMarketSignalMap = {}

  try {
    if (!preview) initialMarketSignals = await getCachedPublicMarketSignalMap()
  } catch (error) {
    console.error("Failed to bootstrap public R3 market signals:", error)
  }

  return (
    <html lang={initialLocale} suppressHydrationWarning className="bg-background">
      <head>
        <script id="trackdash-pwa-prompt-capture" dangerouslySetInnerHTML={{ __html: pwaPromptCaptureScript }} />
      </head>
      <body className={`${trackDashSans.variable} ${trackDashMono.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          forcedTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <StoreProvider readOnlyPreview={preview}>
            <MarketSignalsProvider initialSignals={initialMarketSignals} readOnly={preview}>
              <I18nProvider initialLocale={initialLocale} pinPublicLocale={racingStudio}>
                <I18nBootstrap initialLocale={initialLocale} hasLocaleCookie={hasLocaleCookie} pinPublicLocale={racingStudio}>
                  <RacingStudioProvider value={{ enabled: racingStudio, preview, initiallySignedIn }}>
                    <TooltipProvider>{children}</TooltipProvider>
                  </RacingStudioProvider>
                  {!preview && <PageViewTracker />}
                  {!preview && <CatalogAnalytics />}
                  <ScrollRevealController />
                  {!preview && <PwaInstallManager />}
                  <Toaster position="top-center" />
                </I18nBootstrap>
              </I18nProvider>
            </MarketSignalsProvider>
          </StoreProvider>
        </ThemeProvider>
        {!preview && process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
