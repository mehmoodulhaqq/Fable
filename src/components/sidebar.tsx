"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: ROUTES.home, label: "Home", icon: HomeIcon },
  { href: ROUTES.chats, label: "Chats", icon: ChatIcon },
  { href: ROUTES.gallery, label: "Gallery", icon: GalleryIcon },
  { href: ROUTES.profile, label: "Profile", icon: ProfileIcon },
  { href: ROUTES.settings, label: "Settings", icon: SettingsIcon },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Sidebar"
      className="sticky top-20 flex h-[calc(100dvh-6rem)] w-60 shrink-0 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-surface/60 p-3"
    >
      <Link
        href={ROUTES.home}
        className="mb-3 flex items-center gap-2 px-3 py-2"
        aria-label={`${APP_NAME} home`}
      >
        <Image src="/brand/mark.svg" alt="" width={24} height={24} unoptimized />
        <span className="text-base font-semibold tracking-tight">{APP_NAME}</span>
      </Link>

      {NAV_LINKS.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href !== ROUTES.home && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted hover:bg-surface-raised hover:text-foreground",
            )}
          >
            <Icon />
            {label}
          </Link>
        );
      })}

      <hr className="my-3 border-border" />

      <Link
        href="/characters/new"
        className="flex min-h-11 items-center gap-3 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-contrast transition-opacity hover:opacity-90"
      >
        <PlusIcon />
        Create character
      </Link>
      <Link
        href="/groups/new"
        className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
      >
        <GroupIcon />
        Create group
      </Link>
    </nav>
  );
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function HomeIcon() {
  return <Svg><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" /></Svg>;
}
function ChatIcon() {
  return <Svg><path d="M20 7.5A3.5 3.5 0 0 0 16.5 4h-9A3.5 3.5 0 0 0 4 7.5v6A3.5 3.5 0 0 0 7.5 17H9v3.5L13.5 17h3A3.5 3.5 0 0 0 20 13.5Z" /></Svg>;
}
function GalleryIcon() {
  return <Svg><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="m4 16 4.4-4.4a2 2 0 0 1 2.8 0L16 16.4" /><circle cx="15.8" cy="9.5" r="1.3" /></Svg>;
}
function ProfileIcon() {
  return <Svg><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></Svg>;
}
function SettingsIcon() {
  return <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></Svg>;
}
function PlusIcon() {
  return <Svg><path d="M12 5v14M5 12h14" /></Svg>;
}
function GroupIcon() {
  return <Svg><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M16 5.5a3 3 0 0 1 0 5.8" /></Svg>;
}
