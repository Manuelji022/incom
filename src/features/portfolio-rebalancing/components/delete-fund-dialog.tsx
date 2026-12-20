"use client";

import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/primitives/alert-dialog";
import { Button } from "@/components/primitives/button";
import type { PortfolioCopy } from "./portfolio-format";

type DeleteFundDialogProps = {
  fundLabel: string;
  copy: PortfolioCopy;
  trigger: ReactNode;
  onConfirm: () => void;
};

/** Confirms a fund deletion. Focus returns to the trigger on cancel; confirming is followed by the Undo banner. */
export function DeleteFundDialog({ fundLabel, copy, trigger, onConfirm }: DeleteFundDialogProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{copy.deleteConfirm}</AlertDialogTitle>
        <AlertDialogDescription>{fundLabel}</AlertDialogDescription>
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel asChild><Button variant="outline">{copy.cancel}</Button></AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button variant="destructive" onClick={onConfirm}>{copy.delete}</Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
