import type { Metadata } from "next";
import "./globals.css";
import "./primary-pill.css";
import "./what-i-build.css";
import "./desktop.css";
import { SiteHeader } from "@/components/site-header";
import { DesktopAppsProvider } from "@/components/desktop-apps-provider";
import { ViewerProvider } from "@/components/viewer-provider";
import { SKY_BOOT, SkyClock } from "@/components/sky";
import { SiteAnalytics } from "@/components/site-analytics";

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  title: "Jamie Ho",
  icons: { icon: [{url:"/icon.svg",type:"image/svg+xml"},{url:"/brand/jh-icon-32.png",sizes:"32x32",type:"image/png"}], apple:[{url:"/apple-icon.png",sizes:"180x180",type:"image/png"}] },
  description: "Software engineer in London: distributed systems, cloud and AI engineering.",
  // Google Search Console ownership check (set the token in Vercel; no code change needed).
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-theme="dark" data-sky="day" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKY_BOOT }} />
      </head>
      <body>
        <ViewerProvider>
          <DesktopAppsProvider>
            <SiteHeader />
            {children}
          </DesktopAppsProvider>
        </ViewerProvider>
        <SkyClock />
        <SiteAnalytics />
      </body>
    </html>
  );
}
