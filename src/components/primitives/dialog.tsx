"use client";

import type { ComponentProps } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
function DialogTrigger(props: ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}
const DialogClose = DialogPrimitive.Close;
function DialogTitle({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof DialogPrimitive.Title> & { variant?: "default" | "sheet" }) {
  return (
    <DialogPrimitive.Title
      className={cn(variant === "sheet" && "text-[20px]/7 font-semibold tracking-[-0.01em]", className)}
      {...props}
    />
  );
}

function DialogContent({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { variant?: "default" | "sheet" | "bottom-sheet" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className={cn("fixed inset-0 bg-scrim", variant === "sheet" ? "navigation-overlay z-(--z-menu-scrim)" : "z-(--z-dialog)")}
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed outline-none",
          // The sheet starts at the top edge and sits under the header (--z-header), so the header stays live and undimmed.
          variant === "sheet" && "navigation-sheet inset-x-0 top-0 z-(--z-menu) max-h-dvh overflow-x-hidden overflow-y-auto overscroll-contain bg-page text-primary-foreground",
          // The bottom sheet is pinned to the bottom edge, full width, with a rounded top and a soft upward shadow.
          variant === "bottom-sheet" &&
            "z-(--z-dialog) top-auto bottom-0 start-0 end-0 w-full max-w-none translate-x-0 translate-y-0 gap-3 rounded-t-card rounded-b-none border-0 bg-container px-5 pt-2 pb-6 text-primary-foreground shadow-[0_-8px_40px_-12px_var(--color-black-a50)]",
          variant === "default" &&
            "z-(--z-dialog) start-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-default bg-popover p-6 text-popover-foreground",
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger };
