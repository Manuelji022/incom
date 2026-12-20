import type { ReactNode } from "react";

import { Table, TableCell, TableFooter, TableHead, TableHeader, TableRow, TableRowHeader } from "@/components/primitives/table";
import { cn } from "@/lib/utils";
import type { PortfolioRow, PortfolioTotals } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";
import { actionLabel, deviationLabel, growthTone } from "./row-copy";

export type EditableField = "code" | "name" | "investedCents" | "currentCents" | "targetBps";

type FundsTableProps = {
  rows: PortfolioRow[];
  totals: PortfolioTotals;
  transferCount: number;
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
  label: string;
  caption: string;
  /** Custom portfolios edit values in place; the sample stays read-only. */
  editing: boolean;
  renderInput: (row: PortfolioRow, field: EditableField) => ReactNode;
  renderDelete: (row: PortfolioRow) => ReactNode;
  /** The "Desvío" header hint: how to read the signed values. */
  deviationHelp: string;
};

const numeric = "text-end tabular-nums";

/** Desktop funds table: one row per fund, totals in the footer. Mobile reads the same data as cards. */
export function FundsTable({ rows, totals, transferCount, copy, fmt, label, caption, editing, renderInput, renderDelete, deviationHelp }: FundsTableProps) {
  const allocationComplete = totals.targetBps === 10_000;
  const headers: Array<{ key: string; label: string; className?: string; align?: "start" | "end" }> = [
    { key: "fund", label: copy.fund, className: "w-[30%]" },
    { key: "invested", label: copy.investedShort },
    { key: "current", label: copy.valueNow },
    { key: "return", label: copy.returnLabel },
    { key: "weight", label: copy.weightLabel, align: "end" },
    { key: "target", label: copy.targetCol, align: "end" },
    { key: "deviation", label: copy.deviation, align: "end" },
    { key: "action", label: copy.whatToDo, align: "end" },
  ];

  return (
    <Table label={label} containerDescribedBy="portfolio-table-caption" containerClassName="w-full">
      <caption id="portfolio-table-caption" className="sr-only">{caption}</caption>
      <TableHeader sticky={false}>
        <TableRow>
          {headers.map((header) => (
            <TableHead key={header.key} align={header.align ?? "start"} className={header.className} title={header.key === "deviation" ? deviationHelp : undefined}>
              {header.label}
            </TableHead>
          ))}
          {editing ? <TableHead align="end"><span className="sr-only">{copy.actions}</span></TableHead> : null}
        </TableRow>
      </TableHeader>
      <tbody>
        {rows.map((row) => {
          const deviation = deviationLabel(row, fmt, copy);
          const action = actionLabel(row, fmt, copy);
          return (
            <TableRow key={row.id}>
              <TableRowHeader className="py-4">
                <div className="flex min-w-0 flex-col gap-0.5">
                  {editing ? renderInput(row, "name") : <span className="font-semibold [overflow-wrap:anywhere]">{row.name}</span>}
                  {editing ? renderInput(row, "code") : row.code ? <span className="font-mono text-xs font-normal text-tertiary-foreground">{row.code}</span> : null}
                </div>
              </TableRowHeader>
              <TableCell className={cn(numeric, "text-secondary-foreground")}>{editing ? renderInput(row, "investedCents") : fmt.money(row.investedCents)}</TableCell>
              <TableCell className={cn(numeric, "font-semibold")}>{editing ? renderInput(row, "currentCents") : fmt.money(row.currentCents)}</TableCell>
              <TableCell className={numeric}>
                <span className={cn("block font-semibold", growthTone(row.growthCents))}>{fmt.signedMoney(row.growthCents)}</span>
                <span className={cn("block text-xs", growthTone(row.growthCents))}>{row.growthPercent === null ? "—" : fmt.percent(row.growthPercent, true)}</span>
              </TableCell>
              <TableCell className={cn(numeric)}>{row.currentWeight === null ? "—" : fmt.percent(row.currentWeight)}</TableCell>
              <TableCell className={cn(numeric, "text-secondary-foreground")}>{editing ? renderInput(row, "targetBps") : fmt.targetPercent(row.targetBps)}</TableCell>
              <TableCell className={cn(numeric, deviation.tone)}>{deviation.text}</TableCell>
              <TableCell className={cn(numeric, action.tone)}>{action.text}</TableCell>
              {editing ? <TableCell align="end" className="w-12">{renderDelete(row)}</TableCell> : null}
            </TableRow>
          );
        })}
      </tbody>
      <TableFooter sticky={false}>
        <TableRow>
          <TableCell className="font-semibold">{fmt.fill(copy.totalsRow, { count: rows.length, fundWord: fmt.fundWord(rows.length) })}</TableCell>
          <TableCell className={cn(numeric, "text-secondary-foreground")}>{fmt.money(totals.investedCents)}</TableCell>
          <TableCell className={cn(numeric, "font-semibold")}>{fmt.money(totals.currentCents)}</TableCell>
          <TableCell className={numeric}>
            <span className={cn("block font-semibold", growthTone(totals.growthCents))}>{fmt.signedMoney(totals.growthCents)}</span>
            <span className={cn("block text-xs", growthTone(totals.growthCents))}>{totals.growthPercent === null ? "—" : fmt.percent(totals.growthPercent, true)}</span>
          </TableCell>
          <TableCell className={numeric}>{totals.currentCents > 0 ? fmt.percent(100) : "—"}</TableCell>
          <TableCell className={cn(numeric, allocationComplete ? "" : "text-warning-foreground")}>{fmt.targetPercent(totals.targetBps)}</TableCell>
          <TableCell className={numeric}>—</TableCell>
          <TableCell className={numeric}>{transferCount > 0 ? fmt.fill("{count} {word}", { count: transferCount, word: fmt.transferWord(transferCount) }) : copy.onTarget}</TableCell>
          {editing ? <TableCell /> : null}
        </TableRow>
      </TableFooter>
    </Table>
  );
}
