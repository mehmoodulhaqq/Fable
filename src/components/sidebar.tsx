
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: ROUTES.home, label: "Discover", icon: HomeIcon },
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
      className="flex h-full w-full flex-col gap-2"
    >
      {/* Navigation section */}
      <div className="px-3 pb-2 pt-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted/70">
          Workspace
        </p>
      </div>

      <div className="grid gap-1">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== ROUTES.home && pathname.startsWith(`${href}/`));

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-surface-raised hover:text-foreground"
              )}
            >
              {active && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-primary" />
              )}

              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "bg-transparent text-muted group-hover:bg-background group-hover:text-foreground"
                )}
              >
                <Icon />
              </span>

              <span className="flex-1">{label}</span>

              {active && (
                <span className="size-1.5 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>

      {/* Creation section */}
      <div className="mt-5 border-t border-border/70 pt-5">
        <div className="px-3 pb-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted/70">
            Create
          </p>
        </div>

        <div className="grid gap-2">
          <Link
            href="/characters/new"
            className="group flex min-h-12 items-center gap-3 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-contrast shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/15">
              <PlusIcon />
            </span>
            <span className="flex-1">Create character</span>
            <ArrowIcon />
          </Link>

          <Link
            href="/groups/new"
            className="group flex min-h-12 items-center gap-3 rounded-xl border border-border/70 bg-surface px-3.5 text-sm font-medium text-foreground transition-all duration-200 hover:border-primary/30 hover:bg-surface-raised"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
              <GroupIcon />
            </span>
            <span className="flex-1">Create group</span>
            <ArrowIcon />
          </Link>
        </div>
      </div>

      {/* Bottom section */}
      <div className="mt-auto px-3 pb-4 pt-8">
        <div className="rounded-xl border border-border/70 bg-surface/70 p-3">
          <p className="text-xs font-semibold text-foreground">
            Your creative space
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Discover characters, explore stories, and start conversations.
          </p>
        </div>
      </div>
    </nav>
  );
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[19px] shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function HomeIcon() {
  return (
    <Svg>
      <path d="m3.5 10 8.5-7 8.5 7" />
      <path d="M5.5 9v11h13V9" />
      <path d="M9.5 20v-6h5v6" />
    </Svg>
  );
}

function ChatIcon() {
  return (
    <Svg>
      <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3.5 2v-5A7.5 7.5 0 0 1 11 4h1.5a7.5 7.5 0 0 1 7.5 7.5Z" />
      <path d="M8 11h8M8 14.5h5" />
    </Svg>
  );
}

function GalleryIcon() {
  return (
    <Svg>
      <rect x="3" y="3.5" width="18" height="17" rx="2.5" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 5-5 3.5 3.5 2.5-2.5 5 5" />
    </Svg>
  );
}

function ProfileIcon() {
  return (
    <Svg>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Svg>
  );
}

function SettingsIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.1.9-1.5 2.6-1.4-.5a7.8 7.8 0 0 1-1.7 1l-.3 1.5h-3l-.3-1.5a7.8 7.8 0 0 1-1.7-1l-1.4.5-1.5-2.6 1.1-.9a7.7 7.7 0 0 1 0-2l-1.1-.9 1.5-2.6 1.4.5a7.8 7.8 0 0 1 1.7-1l.3-1.5h3l.3 1.5a7.8 7.8 0 0 1 1.7 1l1.4-.5 1.5 2.6-1.1.9a7.7 7.7 0 0 1 0 2Z" />
    </Svg>
  );
}

function PlusIcon() {
  return (
    <Svg>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

function GroupIcon() {
  return (
    <Svg>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8" />
    </Svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 opacity-50 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
      aria-hidden="true"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}
