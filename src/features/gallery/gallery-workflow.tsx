
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/feedback-states";
import type { GalleryItem } from "@/server/services/gallery-service";

type ImageDimensions = {
  width: number;
  height: number;
};

function MoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-[18px]"
      aria-hidden="true"
    >
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="size-[18px]"
      aria-hidden="true"
    >
      <path d="m18 6-12 12M6 6l12 12" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M12 3v12m-5-5 5 5 5-5" />
      <path d="M5 17v3h14v-3" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" />
      <path d="M10 11v5m4-5v5" />
    </svg>
  );
}

function ImagePlaceholder() {
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 bg-surface-raised p-4 text-muted">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-7 opacity-60"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
      <span className="text-center text-xs">No preview available</span>
    </div>
  );
}

function GalleryImage({
  src,
  alt = "Saved generated image",
  className = "",
  onDimensions,
}: {
  src: string;
  alt?: string;
  className?: string;
  onDimensions?: (dimensions: ImageDimensions) => void;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 bg-surface-raised p-4 text-muted">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7 opacity-60"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="m3 16 5-5 4 4 3-3 6 6" />
        </svg>
        <span className="text-center text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(min-width: 1536px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
      unoptimized
      className={className}
      onLoad={(event) => {
        const image = event.currentTarget;

        if (image.naturalWidth && image.naturalHeight) {
          onDimensions?.({
            width: image.naturalWidth,
            height: image.naturalHeight,
          });
        }
      }}
      onError={() => setFailed(true)}
    />
  );
}

export function GalleryWorkflow({ items }: { items: GalleryItem[] }) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  const [galleryItems, setGalleryItems] = useState(items);
  const [imageDimensions, setImageDimensions] = useState<
    Record<string, ImageDimensions>
  >({});
  const [imageReady, setImageReady] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GalleryItem | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGalleryItems(items);
  }, [items]);

  // Preload images and detect their actual dimensions before showing cards.
  // This prevents cards from initially using the wrong portrait aspect ratio.
  useEffect(() => {
    let cancelled = false;
    const preloadedImages: HTMLImageElement[] = [];

    for (const item of galleryItems) {
      if (!item.imageUrl || imageReady[item.id]) continue;

      const image = new window.Image();
      preloadedImages.push(image);

      image.onload = () => {
        if (cancelled) return;

        if (image.naturalWidth && image.naturalHeight) {
          setImageDimensions((current) => ({
            ...current,
            [item.id]: {
              width: image.naturalWidth,
              height: image.naturalHeight,
            },
          }));
        }

        setImageReady((current) => ({
          ...current,
          [item.id]: true,
        }));
      };

      image.onerror = () => {
        if (cancelled) return;

        setImageReady((current) => ({
          ...current,
          [item.id]: true,
        }));
      };

      image.src = item.imageUrl;
    }

    return () => {
      cancelled = true;

      for (const image of preloadedImages) {
        image.onload = null;
        image.onerror = null;
      }
    };
  }, [galleryItems, imageReady]);

  useEffect(() => {
    if (!selectedItem && !pendingDelete) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (pendingDelete) {
          setPendingDelete(null);
        } else {
          setSelectedItem(null);
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedItem, pendingDelete]);

  useEffect(() => {
    if (!openMenuId) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  function handleImageDimensions(
    itemId: string,
    dimensions: ImageDimensions,
  ) {
    setImageDimensions((current) => {
      const previous = current[itemId];

      if (
        previous?.width === dimensions.width &&
        previous?.height === dimensions.height
      ) {
        return current;
      }

      return {
        ...current,
        [itemId]: dimensions,
      };
    });

    setImageReady((current) => ({
      ...current,
      [itemId]: true,
    }));
  }

  async function handleDownload(item: GalleryItem) {
    setOpenMenuId(null);
    setError(null);
    setDownloadingId(item.id);

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "download-gallery",
          id: item.id,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;

        throw new Error(payload?.error || "Could not download this image.");
      }

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const disposition = response.headers.get("content-disposition") ?? "";
      const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
      const filename = filenameMatch?.[1] || `fable-image-${item.id}.jpg`;

      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
      }, 1000);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Could not download this image.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete() {
    if (!pendingDelete || deleting) return;

    setDeleting(true);
    setError(null);

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "delete-gallery",
          id: pendingDelete.id,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Could not delete this image.");
      }

      const deletedId = pendingDelete.id;

      setGalleryItems((current) =>
        current.filter((item) => item.id !== deletedId),
      );

      setImageDimensions((current) => {
        const next = { ...current };
        delete next[deletedId];
        return next;
      });

      setImageReady((current) => {
        const next = { ...current };
        delete next[deletedId];
        return next;
      });

      if (selectedItem?.id === deletedId) {
        setSelectedItem(null);
      }

      setPendingDelete(null);
      setOpenMenuId(null);
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete this image.",
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (galleryItems.length === 0) {
    return (
      <div className="mx-auto w-full max-w-2xl py-8 sm:py-12">
        <EmptyState
          title="No saved images yet"
          description="Create your first image or generate one in a conversation. Your saved images will appear here."
          action={
            <Link
              href="/gallery/create"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create your first image
            </Link>
          }
        />
      </div>
    );
  }

  const selectedDimensions = selectedItem
    ? imageDimensions[selectedItem.id] ?? { width: 4, height: 3 }
    : { width: 4, height: 3 };

  const selectedAspectRatio =
    selectedDimensions.width / selectedDimensions.height;

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 rounded-md p-0.5 transition hover:bg-red-500/10"
            aria-label="Dismiss error"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {galleryItems.map((item) => {
          const dimensions = imageDimensions[item.id] ?? {
            width: 4,
            height: 3,
          };

          const ready = imageReady[item.id];

          return (
            <li key={item.id} className="min-w-0">
              <div className="group relative">
                <div
                  className="relative overflow-hidden rounded-lg bg-surface-raised sm:rounded-2xl sm:border sm:border-border/70 sm:shadow-sm sm:transition sm:duration-300 sm:group-hover:-translate-y-1 sm:group-hover:border-primary/40 sm:group-hover:shadow-xl sm:group-hover:shadow-primary/5"
                  style={{
                    aspectRatio: `${dimensions.width} / ${dimensions.height}`,
                  }}
                >
                  {item.imageUrl ? (
                    <>
                      {!ready && (
                        <div className="absolute inset-0 animate-pulse bg-surface-raised" />
                      )}

                      {ready && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setSelectedItem(item);
                          }}
                          aria-label="Preview saved image"
                          className="absolute inset-0 z-0 block size-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-primary"
                        >
                          <GalleryImage
                            src={item.imageUrl}
                            onDimensions={(loadedDimensions) =>
                              handleImageDimensions(item.id, loadedDimensions)
                            }
                            className="object-cover transition-transform duration-500 ease-out sm:group-hover:scale-[1.025]"
                          />
                        </button>
                      )}
                    </>
                  ) : (
                    <ImagePlaceholder />
                  )}

                  <div
                    ref={openMenuId === item.id ? menuRef : null}
                    className="absolute right-1.5 top-1.5 z-10 sm:right-2 sm:top-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId((current) =>
                          current === item.id ? null : item.id,
                        );
                      }}
                      aria-label="Image options"
                      aria-haspopup="menu"
                      aria-expanded={openMenuId === item.id}
                      className="flex size-8 items-center justify-center rounded-md bg-black/35 text-white shadow-sm backdrop-blur-md transition hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-9"
                    >
                      <MoreIcon />
                    </button>

                    {openMenuId === item.id && (
                      <div
                        role="menu"
                        className="absolute right-0 top-9 z-20 w-max min-w-[132px] overflow-hidden rounded-lg border border-white/15 bg-surface/90 p-1 shadow-xl shadow-black/20 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 sm:top-10"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          disabled={downloadingId === item.id}
                          onClick={() => handleDownload(item)}
                          className="inline-flex min-h-8 w-auto items-center gap-2 whitespace-nowrap rounded-md px-2.5 text-left text-xs font-medium text-foreground transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
                        >
                          <DownloadIcon />
                          {downloadingId === item.id
                            ? "Downloading..."
                            : "Download image"}
                        </button>

                        <div className="my-1 h-px bg-border/50" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            setPendingDelete(item);
                          }}
                          className="inline-flex min-h-8 w-auto items-center gap-2 whitespace-nowrap rounded-md px-2.5 text-left text-xs font-medium text-red-500 transition hover:bg-red-500/10 dark:text-red-400"
                        >
                          <TrashIcon />
                          Delete image
                        </button>
                      </div>
                    )}
                  </div>

                  {downloadingId === item.id && (
                    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
                      <span className="rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white">
                        Preparing download...
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {selectedItem && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-black/70 p-3 backdrop-blur-[2px] sm:p-4"
          style={{
  minHeight: "100dvh",
}}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedItem(null);
            }
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Image preview"
            className="relative isolate overflow-hidden rounded-md shadow-[0_12px_60px_rgba(0,0,0,0.35)]"
            style={{
              width: `min(96vw, calc((100dvh - 32px) * ${selectedAspectRatio}))`,
              aspectRatio: `${selectedDimensions.width} / ${selectedDimensions.height}`,
              maxWidth: "calc(100vw - 24px)",
              maxHeight: "calc(100dvh - 24px)",
            }}
          >
            {imageReady[selectedItem.id] ? (
              <GalleryImage
                src={selectedItem.imageUrl}
                alt="Full-size saved generated image"
                onDimensions={(dimensions) =>
                  handleImageDimensions(selectedItem.id, dimensions)
                }
                className="object-contain"
              />
            ) : (
              <div className="absolute inset-0 animate-pulse bg-surface-raised" />
            )}

            <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
              <button
                type="button"
                disabled={downloadingId === selectedItem.id}
                onClick={() => handleDownload(selectedItem)}
                aria-label="Download image"
                title="Download image"
                className="flex size-10 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-white shadow-lg backdrop-blur-xl transition hover:border-white/40 hover:bg-black/75 hover:scale-105 disabled:cursor-wait disabled:opacity-50"
              >
                <DownloadIcon />
              </button>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close image preview"
                title="Close preview"
                className="flex size-10 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-white shadow-lg backdrop-blur-xl transition hover:border-white/40 hover:bg-black/75 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <CloseIcon />
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-background/65 p-4 backdrop-blur-md">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-image-title"
            aria-describedby="delete-image-description"
            className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-2xl shadow-black/20 sm:rounded-2xl sm:p-6"
          >
            <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
              <TrashIcon />
            </div>

            <h2
              id="delete-image-title"
              className="text-base font-semibold text-foreground"
            >
              Delete this image?
            </h2>

            <p
              id="delete-image-description"
              className="mt-2 text-sm leading-relaxed text-muted"
            >
              This image will be permanently removed from your Gallery. This
              action cannot be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground transition hover:bg-surface-raised disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete image"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
