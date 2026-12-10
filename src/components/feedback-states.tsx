
"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/form-controls";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-2xl bg-gradient-to-r from-surface via-surface-raised to-surface",
        className
      )}
    />
  );
}

export function LoadingState({
  label = "Loading",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-5 py-16 text-center",
        className
      )}
    >
      <div className="relative flex size-14 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-primary/15 border-t-primary" />
        <span className="size-2.5 rounded-full bg-primary shadow-[0_0_18px] shadow-primary/50" />
      </div>

      <div className="grid gap-1">
        <span className="text-sm font-semibold text-foreground">
          {label}
          <span className="animate-pulse">...</span>
        </span>
        <span className="text-xs text-muted">
          Just a moment
        </span>
      </div>
    </div>
  );
}

interface FeedbackStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: FeedbackStateProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-border/70 bg-surface/50 px-6 py-16 text-center",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 size-64 rounded-full bg-primary/[0.07] blur-3xl"
      />

      <span className="relative mb-6 flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-sm">
        {icon ?? <SparkleIcon className="size-8" />}
      </span>

      <div className="relative grid justify-items-center gap-2">
        <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>

        {description && (
          <p className="max-w-sm text-sm leading-6 text-muted">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="relative mt-6">
          {action}
        </div>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this right now.",
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-danger/15 bg-danger/[0.03] px-6 py-14 text-center",
        className
      )}
    >
      <span className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
        <AlertIcon className="size-7" />
      </span>

      <h2 className="text-lg font-bold text-foreground">{title}</h2>

      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        {description}
      </p>

      {onRetry && (
        <Button variant="secondary" size="md" className="mt-6" onClick={onRetry}>
          <RetryIcon className="size-4" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

interface OfflineStateProps {
  onRetry?: () => void;
  className?: string;
}

export function OfflineState({ onRetry, className }: OfflineStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-border/70 bg-surface/50 px-6 py-14 text-center",
        className
      )}
    >
      <span className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface-raised text-muted">
        <OfflineIcon className="size-7" />
      </span>

      <h2 className="text-lg font-bold text-foreground">
        You're offline
      </h2>

      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        Check your internet connection. We'll be ready when you're back.
      </p>

      {onRetry && (
        <Button variant="secondary" size="md" className="mt-6" onClick={onRetry}>
          <RetryIcon className="size-4" />
          Reconnect
        </Button>
      )}
    </div>
  );
}

function SparkleIcon({ className }: { className?: string }) {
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
      <path d="M12 3.5c.7 3.9 2.1 5.3 6 6-3.9.7-5.3 2.1-6 6-.7-3.9-2.1-5.3-6-6 3.9-.7 5.3-2.1 6-6Z" />
      <path d="M18.5 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" />
    </svg>
  );
}

function AlertIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5" />
      <path d="M12 16.5h.01" />
    </svg>
  );
}

function OfflineIcon({ className }: { className?: string }) {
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
      <path d="M2 2l20 20" />
      <path d="M8.5 16.4a5 5 0 0 1 7 0" />
      <path d="M5 12.9a10 10 0 0 1 4.4-2.5" />
      <path d="M19 12.9a10 10 0 0 0-2-1.5" />
      <path d="M2 8.8a15 15 0 0 1 4.2-2.6" />
      <path d="M22 8.8a15 15 0 0 0-11.3-3.7" />
      <path d="M12 20h.01" />
    </svg>
  );
}

function RetryIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 7v5h-5" />
      <path d="M4 17v-5h5" />
      <path d="M5.6 9a7 7 0 0 1 11.8-2L20 12" />
      <path d="M4 12l2.6 5a7 7 0 0 0 11.8-2" />
    </svg>
  );
}
