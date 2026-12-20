"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/primitives/dialog";
import { NumericField } from "@/components/primitives/numeric-field";
import { formatCentsForInput, parseMoneyToCents, type PortfolioFund } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";

type ValueSheetProps = {
  funds: PortfolioFund[];
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
  onCommit: (id: string, currentCents: number) => void;
  className?: string;
};

/** Bottom sheet that walks through each fund's current value, one at a time. Values commit on "Siguiente". */
export function ValueSheet({ funds, copy, fmt, onCommit, className = "" }: ValueSheetProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const last = funds.length - 1;
  const fund = funds[Math.min(index, last)];
  const fieldId = fund ? `value-sheet-${fund.id}` : "value-sheet-empty";

  if (!fund) return null;

  const draft = drafts[fund.id] ?? formatCentsForInput(fund.currentCents);
  const draftCents = parseMoneyToCents(draft);
  const delta = draftCents === null ? "—" : fmt.signedMoney(draftCents - fund.currentCents);

  function reset() {
    setIndex(0);
    setDrafts({});
    setError(null);
  }

  function advance() {
    if (!fund) return;
    if (draftCents === null) {
      setError(copy.moneyRequired);
      return;
    }
    onCommit(fund.id, draftCents);
    setError(null);
    if (index >= last) setOpen(false);
    else setIndex(index + 1);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className={`h-11 w-fit px-5 md:hidden ${className}`}>{copy.updateValues}</Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        // Start on the amount, not on the first button, so the keyboard can enter it straight away.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          document.getElementById(fieldId)?.focus();
        }}
        className="top-auto bottom-0 start-0 end-0 w-full max-w-none translate-x-0 translate-y-0 gap-3 rounded-t-card rounded-b-none border-0 bg-container px-5 pt-2 pb-6 text-primary-foreground shadow-[0_-8px_40px_-12px_var(--color-black-a50)]"
      >
        <span aria-hidden="true" className="mx-auto h-1.5 w-10 rounded-full bg-border-strong" />
        <div className="flex items-center justify-between gap-3">
          <DialogTitle className="font-sans text-[20px]/7 font-semibold tracking-[-0.01em]">
            {fmt.fill(copy.sheetTitle, { name: fund.name, index: Math.min(index, last) + 1, total: funds.length })}
          </DialogTitle>
          <Button onClick={advance} className="h-11 rounded-full px-5">{index >= last ? copy.done : copy.next}</Button>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {funds.map((item, position) => (
            <span key={item.id} className={`h-1 grow basis-0 rounded-full ${position <= index ? "bg-positive-foreground" : "bg-sunken"}`} />
          ))}
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <NumericField
            id={fieldId}
            name={`current-${fund.id}`}
            label={copy.valueToday}
            unit="€"
            value={draft}
            className="font-semibold tracking-[-0.03em] text-heading"
            error={error ?? undefined}
            onChange={(event) => {
              const next = event.currentTarget.value;
              setError(null);
              setDrafts((current) => ({ ...current, [fund.id]: next }));
            }}
          />
          <p className="font-sans text-sm/5 tabular-nums text-secondary-foreground">
            {fmt.fill(copy.hintBefore, { before: fmt.money(fund.currentCents), delta })}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
