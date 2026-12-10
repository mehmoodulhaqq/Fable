"use client";

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { IconButton } from "@/components/form-controls";

export interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  label?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  label,
  children,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      onOpenChange(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? headingId : undefined}
      aria-label={!title ? label : undefined}
      onClose={() => onOpenChange(false)}
      onClick={handleBackdropClick}
      className="fixed inset-0 m-0 mt-auto w-full max-w-none border-0 bg-transparent p-0 text-foreground"
    >
      <div className="relative mx-auto max-h-[85dvh] w-full max-w-lg animate-sheet-up overflow-y-auto rounded-t-3xl border border-line bg-surface-raised px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted/40"
        />
        {title ? (
          <div className="flex items-start justify-between gap-4 pr-10">
            <div>
              <h2 id={headingId} className="text-base font-semibold">
                {title}
              </h2>
              {description ? (
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
        <IconButton
          label="Close sheet"
          onClick={() => onOpenChange(false)}
          className="absolute right-1.5 top-1.5"
        >
          <CloseIcon className="size-5" />
        </IconButton>
        <div className="pt-2">{children}</div>
      </div>
    </dialog>
  );
}

function CloseIcon({ className }: { className?: string }) {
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
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </svg>
  );
}
