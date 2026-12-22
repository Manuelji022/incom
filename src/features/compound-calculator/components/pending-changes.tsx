import { Button } from "@/components/primitives/button";
import type { PendingChangesPlacement } from "@/features/compound-calculator/hooks/use-pending-changes-placement";
import { cn } from "@/lib/utils";

type PendingChangesProps = {
  /** `inline` sits at the end of the assumptions row; `floating` is a bar at the bottom of the screen. */
  placement: PendingChangesPlacement;
  /** Already formatted, e.g. "2 changes". */
  count: string;
  text: { discard: string; recalculate: string; calculating: string };
  submitting: boolean;
  onRecalculate: () => void;
  onDiscard: () => void;
};

const placementClasses: Record<PendingChangesPlacement, string> = {
  inline: "shrink-0 gap-2",
  floating:
    "fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-(--z-action-bar) mx-auto max-w-[26rem] justify-between gap-1 rounded-full bg-container py-2 ps-5 pe-2 shadow-floating",
};

/** Edited values wait here until the user asks for a new calculation. */
export function PendingChanges({ placement, count, text, submitting, onRecalculate, onDiscard }: PendingChangesProps) {
  return (
    <div data-slot="pending-changes" data-placement={placement} className={cn("flex items-center", placementClasses[placement])}>
      <span className="text-label font-medium whitespace-nowrap text-secondary-foreground">{count}</span>
      <div className="flex items-center gap-1 sm:gap-2">
        {/* aria-disabled, not disabled: a disabled button drops focus while the request runs. */}
        <Button variant="ghost" size="pill-lg" aria-disabled={submitting || undefined} onClick={onDiscard}>{text.discard}</Button>
        <Button size="pill-lg" aria-disabled={submitting || undefined} aria-keyshortcuts="Meta+Enter Control+Enter" onClick={onRecalculate}>
          {submitting ? text.calculating : text.recalculate}
        </Button>
      </div>
    </div>
  );
}
