"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME, ROUTES } from "@/lib/constants";

const iconLinkClasses =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground";

export function TopBar() {
  const pathname = usePathname();
  const isHome = pathname === ROUTES.home;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex min-h-14 w-full max-w-2xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href={ROUTES.home}
          aria-label={`${APP_NAME} home`}
          className="flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-foreground"
        >
          <Image
            src="/brand/mark.svg"
            alt=""
            width={28}
            height={28}
            unoptimized
            priority
          />
          <span className="text-lg font-semibold tracking-tight">
            {APP_NAME}
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {!isHome ? (
            <Link href={ROUTES.search} aria-label="Search" className={iconLinkClasses}>
              <SearchIcon className="size-6" />
            </Link>
          ) : null}
          <Link
            href={ROUTES.settings}
            aria-label="Settings"
            className={iconLinkClasses}
          >
            <SettingsIcon className="size-6" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.22 3h-.44a1.5 1.5 0 0 0-1.5 1.5v.14a1.5 1.5 0 0 1-.75 1.3l-.32.19a1.5 1.5 0 0 1-1.5 0l-.12-.07a1.5 1.5 0 0 0-2.05.55l-.17.29a1.5 1.5 0 0 0 .55 2.05l.12.07a1.5 1.5 0 0 1 .75 1.29v.38a1.5 1.5 0 0 1-.75 1.3l-.12.07a1.5 1.5 0 0 0-.55 2.05l.17.29a1.5 1.5 0 0 0 2.05.55l.12-.07a1.5 1.5 0 0 1 1.5 0l.32.19a1.5 1.5 0 0 1 .75 1.3v.14a1.5 1.5 0 0 0 1.5 1.5h.44a1.5 1.5 0 0 0 1.5-1.5v-.14a1.5 1.5 0 0 1 .75-1.3l.32-.19a1.5 1.5 0 0 1 1.5 0l.12.07a1.5 1.5 0 0 0 2.05-.55l.17-.29a1.5 1.5 0 0 0-.55-2.05l-.12-.07a1.5 1.5 0 0 1-.75-1.3v-.38a1.5 1.5 0 0 1 .75-1.29l.12-.07a1.5 1.5 0 0 0 .55-2.05l-.17-.29a1.5 1.5 0 0 0-2.05-.55l-.12.07a1.5 1.5 0 0 1-1.5 0l-.32-.19a1.5 1.5 0 0 1-.75-1.3V4.5A1.5 1.5 0 0 0 12.22 3Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
