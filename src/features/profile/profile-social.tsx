"use client";

import { Button } from "@/components/form-controls";

export function ProfileSocial({
  profile,
  onEdit,
  onShare,
}: {
  profile: {
    displayName: string;
    username: string | null;
    description: string | null;
    avatarUrl: string | null;
    followersCount: number;
    followingCount: number;
    isOwner: boolean;
  };
  onEdit: () => void;
  onShare: () => void;
}) {
  return (
    <div>
      <p className="text-sm text-muted">
        Profile for {profile.displayName}
      </p>
      <Button variant="secondary" onClick={onEdit}>
        Edit Profile
      </Button>
      {profile.isOwner
        ? (
          <Button variant="secondary" onClick={onShare}>
            Share Profile
          </Button>
        ) : (
          <Button variant="secondary" onClick={onShare}>
            Continue with Google
          </Button>
        )
      }
      <Button variant="secondary" onClick={() => window.open("", "_blank")}>
        View Profile
      </Button>
    </div>
  );
}
