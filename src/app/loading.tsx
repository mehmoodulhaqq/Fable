import { LoadingState } from "@/components/feedback-states";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <LoadingState label="Preparing Fable" />
    </div>
  );
}
