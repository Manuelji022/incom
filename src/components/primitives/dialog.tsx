"use client";

import type { ComponentProps } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
function DialogTrigger(props: ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}
const DialogClose = DialogPrimitive.Close;
const DialogTitle = DialogPrimitive.Title;

function DialogContent({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { variant?: "default" | "sheet" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className={cn("fixed inset-0 bg-black/40", variant === "sheet" ? "navigation-overlay z-30" : "z-50")}
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed z-50 outline-none",
          // The sheet starts at the top edge and sits under the header (z-40), so the header stays live and undimmed.
          variant === "sheet"
            ? "navigation-sheet inset-x-0 top-0 z-[35] max-h-dvh overflow-x-hidden overflow-y-auto overscroll-contain bg-page text-primary-foreground"
            : "start-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-default bg-popover p-6 text-popover-foreground",
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger };
