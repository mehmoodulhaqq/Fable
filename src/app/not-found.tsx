import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
        404
      </p>
      <h1 className="text-balance text-2xl font-semibold">
        This page isn&rsquo;t part of the story
      </h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted">
        The page you&rsquo;re looking for doesn&rsquo;t exist or has moved
        somewhere new.
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-contrast transition-opacity hover:opacity-90"
      >
        Back to Fable
      </Link>
    </main>
  );
}
