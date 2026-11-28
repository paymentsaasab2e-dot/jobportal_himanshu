import type { Metadata } from "next";
import "./globals.css";
/* Self-hosted fonts — no request to fonts.googleapis.com (works offline / blocked networks) */
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/arimo/400.css";
import "@fontsource/arimo/700.css";
import { ToastProvider } from "@/components/common/toast/ToastProvider";
import { AuthProvider } from "@/components/auth/AuthContext";
import { InactivityGuard } from "@/components/auth/InactivityGuard";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { P1JobThemeSync } from "@/components/theme/P1JobThemeSync";
import GlobalHeader from "@/components/common/GlobalHeader";
import ApiHealthChecker from "@/components/common/ApiHealthChecker";
import GlobalFooter from "@/components/common/GlobalFooter";
import { NavigationLoader } from "@/components/common/NavigationLoader";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { IntlProvider } from "@/components/i18n/IntlProvider";
import { BROWSER_TRANSLATE_GUARD_SCRIPT } from "@/components/i18n/browserTranslateGuard";
import { TokensProvider } from "@/components/tokens/TokensContext";
import { DeferredPortalHosts } from "@/components/common/DeferredPortalHosts";
// Self-hosted Geist (replaces next/font/google, which downloads from Google at build time).
import "@fontsource-variable/geist";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    default: "HR Yantra",
    template: "%s | HR Yantra",
  },
  description: "AI-powered career dashboard and learning platform",
  icons: {
    icon: "/fs.png",
    shortcut: "/fs.png",
    apple: "/fs.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans")}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BROWSER_TRANSLATE_GUARD_SCRIPT }} />
      </head>
      <body className="antialiased">
        <IntlProvider>
          <ApiHealthChecker />
          <ToastProvider>
            <AuthProvider>
              <InactivityGuard>
                <QueryProvider>
                <TokensProvider>
                <AuthGuard>
                  <P1JobThemeSync />
                  <NavigationLoader />
                  <GlobalHeader />
                  <main className="min-h-[calc(100dvh-var(--app-header-height,96px))]">
                    {children}
                  </main>
                  <GlobalFooter />
                  {/* Non-critical hosts: deferred after first paint (P1-2) */}
                  <DeferredPortalHosts />
                </AuthGuard>
                </TokensProvider>
                </QueryProvider>
              </InactivityGuard>
            </AuthProvider>
          </ToastProvider>
        </IntlProvider>
      </body>
    </html>
  );
}
