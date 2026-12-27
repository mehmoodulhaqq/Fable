
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";



import {
  DEFAULT_THEME,
  THEME_BACKGROUNDS,
  THEME_INIT_SCRIPT,
} from "@/lib/theme";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Fable — AI characters with a story",
    template: "%s · Fable",
  },
  description:
    "Discover, create, and chat with original AI characters on Fable.",
  applicationName: "Fable",
  icons: {
    icon: ["/brand/mark.svg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: THEME_BACKGROUNDS[DEFAULT_THEME],
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${geistSans.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>

      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
    

        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {children}
      </body>
    </html>
  );
}
