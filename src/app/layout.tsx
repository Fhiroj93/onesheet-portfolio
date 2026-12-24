import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { site } from "@/config/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author.name, url: site.author.github }],
  creator: site.author.name,
  openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description, locale: "en" },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c9b8ff" },
    { media: "(prefers-color-scheme: dark)", color: "#1f1030" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // The big name is the first thing people see, so its typeface must not come late.
  for (const font of ["rozha-one", "familjen-grotesk"]) preload(`/fonts/${font}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="absolute left-2 top-2 z-50 -translate-y-20 bg-ink px-5 py-3 font-semibold text-white focus-visible:translate-y-0">
          Skip to the page
        </a>
        {children}
      </body>
    </html>
  );
}
