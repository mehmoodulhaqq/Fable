"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { BottomSheet } from "@/components/bottom-sheets";
import { CREATE_MENU_ITEMS, NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { NavItemKey } from "@/types/domain";

type NavIconKey = Exclude<NavItemKey, "create">;

const NAV_ICONS: Record<
  NavIconKey,
  (props: { className?: string }) => React.ReactNode
> = {
  home: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" />
    </svg>
  ),
  chats: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M20 7.5A3.5 3.5 0 0 0 16.5 4h-9A3.5 3.5 0 0 0 4 7.5v6A3.5 3.5 0 0 0 7.5 17H9v3.5L13.5 17h3A3.5 3.5 0 0 0 20 13.5Z" />
    </svg>
  ),
  gallery: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="m4 16 4.4-4.4a2 2 0 0 1 2.8 0L16 16.4" />
      <path d="m14.5 14.5 1.7-1.7a2 2 0 0 1 2.8 0L21 14.9" />
      <circle cx="15.8" cy="9.5" r="1.3" />
    </svg>
  ),
  profile: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  ),
};

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNavigation() {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setCreateOpen(false);
  }, [pathname]);

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid w-full max-w-2xl grid-cols-5">
          {NAV_ITEMS.map((item) => {
            if (item.key === "create") {
              return (
                <li key={item.key} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={createOpen}
                    className="flex min-h-16 w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-sm font-medium transition-colors hover:text-foreground"
                  >
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform",
                        createOpen && "scale-95",
                      )}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-5"
                      >
                        <path d="M12 5v14" />
                        <path d="M5 12h14" />
                      </svg>
                    </span>
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            }

            if (!item.href) {
              return null;
            }

            const active = isActivePath(pathname, item.href);
            const Icon = NAV_ICONS[item.key];

            return (
              <li key={item.key} className="min-w-0">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary transition-opacity",
                      active ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <Icon />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <BottomSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create"
        description="Start a new story your way."
      >
        <ul className="grid gap-2">
          {CREATE_MENU_ITEMS.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                onClick={() => setCreateOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 transition-colors hover:bg-surface-raised"
              >
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background/40 text-primary"
                >
                  {item.key === "group" ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-6"
                    >
                      <circle cx="9" cy="8" r="3" />
                      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
                      <path d="M16 5.5a3 3 0 0 1 0 5.8" />
                      <path d="M17 14.5a5 5 0 0 1 3.5 4.5" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-6"
                    >
                      <circle cx="10" cy="8" r="3.2" />
                      <path d="M4 19a6 6 0 0 1 12 0" />
                      <path d="M19 8v6" />
                      <path d="M16 11h6" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    {item.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  );
}