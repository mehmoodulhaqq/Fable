
"use client";

import Image from "next/image";
import { useState } from "react";

import { DEFAULT_AVATAR_SRC } from "@/lib/constants";
import { cn, getInitials } from "@/lib/utils";

const avatarSizes = {
  xs: { className: "size-6 text-[0.625rem]", pixels: 24 },
  sm: { className: "size-8 text-xs", pixels: 32 },
  md: { className: "size-10 text-sm", pixels: 40 },
  lg: { className: "size-14 text-base", pixels: 56 },
  xl: { className: "size-20 text-xl", pixels: 80 },
} as const;

export type AvatarSize = keyof typeof avatarSizes;

export interface AvatarProps {
  src?: string | null;
  alt: string;
  size?: AvatarSize;
  className?: string;
}

function isSupabaseStorageImage(src: string): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!supabaseUrl) {
    return false;
  }

  try {
    const imageUrl = new URL(src);
    const projectUrl = new URL(supabaseUrl);

    return (
      imageUrl.origin === projectUrl.origin &&
      imageUrl.pathname.startsWith("/storage/v1/object/")
    );
  } catch {
    return false;
  }
}

export function Avatar({
  src,
  alt,
  size = "md",
  className,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const { className: sizeClasses, pixels } = avatarSizes[size];
  const imageSrc = src ?? DEFAULT_AVATAR_SRC;
  const showImage = imageSrc !== failedSrc;

  return (
    <span
      role={showImage ? undefined : "img"}
      aria-label={showImage ? undefined : alt}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-linear-to-br from-surface to-surface-raised font-semibold text-foreground",
        sizeClasses,
        className,
      )}
    >
      {showImage ? (
        <Image
          src={imageSrc}
          alt={alt}
          fill
          sizes={`${pixels}px`}
          unoptimized={
            imageSrc !== DEFAULT_AVATAR_SRC &&
            !isSupabaseStorageImage(imageSrc)
          }
          onError={() => setFailedSrc(imageSrc)}
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(alt)}</span>
      )}
    </span>
  );
}
