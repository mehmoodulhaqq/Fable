
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: ROUTES.home, label: "Home" },
  { href: ROUTES.chats, label: "Chats" },
  { href: ROUTES.gallery, label: "Gallery" },
  { href: ROUTES.profile, label: "Profile" },
  { href: ROUTES.settings, label: "Settings" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== ROUTES.home && pathname.startsWith(`${href}/`));
}

export function TopBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[68px] w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href={ROUTES.home}
          aria-label={`${APP_NAME} home`}
          className="group flex min-h-11 shrink-0 items-center gap-2.5"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/15">
            <Image
              src="/brand/mark.svg"
              alt=""
              width={25}
              height={25}
              unoptimized
              priority
            />
          </span>

          <span className="text-xl font-bold tracking-tight text-foreground">
            {APP_NAME}
          </span>
        </Link>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/characters/new"
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-contrast shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="size-4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create character
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="topbar-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex size-10 items-center justify-center rounded-full border border-border/70 bg-surface text-foreground transition-colors hover:bg-surface-raised md:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="size-5"
            aria-hidden="true"
          >
            {menuOpen ? (
              <>
                <path d="m6 6 12 12" />
                <path d="m18 6-12 12" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation */}
      {menuOpen && (
        <nav
          id="topbar-menu"
          aria-label="Mobile navigation"
          className="border-t border-border/70 bg-background px-4 py-4 md:hidden"
        >
          <div className="grid gap-1">
            {LINKS.map((link) => {
              const active = isActive(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted hover:bg-surface hover:text-foreground"
                  )}
                >
                  {link.label}

                  {active && (
                    <span className="size-1.5 rounded-full bg-primary" />
                  )}
                </Link>
              );
            })}
          </div>

          <Link
            href="/characters/new"
            onClick={() => setMenuOpen(false)}
            className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-contrast"
          >
            <span aria-hidden="true">+</span>
            Create character
          </Link>
        </nav>
      )}
    </header>
  );
}
