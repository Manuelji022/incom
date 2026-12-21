import { useMemo, useState, type ReactNode } from "react";

import { Table, TableCell, TableFooter, TableHead, TableHeader, TableRow, TableRowHeader, TableSortButton, type TableSortDirection } from "@/components/primitives/table";
import { cn } from "@/lib/utils";
import type { PortfolioRow, PortfolioTotals } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";
import { actionLabel, deviationLabel, growthTone } from "./row-copy";

export type EditableField = "code" | "name" | "investedCents" | "currentCents" | "targetBps";
/** Which layout renders an editor, so the table and the deck never share a DOM id. */
export type EditableLayout = "table" | "deck";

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
  renderInput: (row: PortfolioRow, field: EditableField, layout: EditableLayout) => ReactNode;
  renderDelete: (row: PortfolioRow) => ReactNode;
  /** The "Desvío" header hint: how to read the signed values. */
  deviationHelp: string;
};

type SortKey = "name" | "investedCents" | "currentCents" | "growthCents" | "currentWeight" | "targetBps" | "differencePp" | "differenceCents";

/** Sort value per column. Rows without a value (no weight yet, no invested amount) sort last in both directions. */
function sortValue(row: PortfolioRow, key: SortKey): number | string | null {
  return key === "name" ? row.name.toLocaleLowerCase() : row[key];
}

function compareRows(a: PortfolioRow, b: PortfolioRow, key: SortKey, direction: "asc" | "desc") {
  const va = sortValue(a, key);
  const vb = sortValue(b, key);
  if (va === null && vb === null) return 0;
  if (va === null) return 1;
  if (vb === null) return -1;
  const order = typeof va === "string" && typeof vb === "string" ? va.localeCompare(vb) : Number(va) - Number(vb);
  return direction === "asc" ? order : -order;
}

/** Desktop funds table: one row per fund, totals in the footer. Mobile reads the same data as cards. */
export function FundsTable({ rows, totals, transferCount, copy, fmt, label, caption, editing, renderInput, renderDelete, deviationHelp }: FundsTableProps) {
  const allocationComplete = totals.targetBps === 10_000;
  // Sorting is per column: first click ascending, second descending, third back to the table's own order.
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" } | null>(null);
  const sortedRows = useMemo(
    () => (sort ? [...rows].sort((a, b) => compareRows(a, b, sort.key, sort.direction)) : rows),
    [rows, sort],
  );
  function toggleSort(key: SortKey) {
    setSort((current) => {
      if (!current || current.key !== key) return { key, direction: "asc" };
      if (current.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  }
  const headers: Array<{ key: SortKey; label: string; className?: string; align?: "start" | "end" }> = [
    { key: "name", label: copy.fund },
    { key: "investedCents", label: copy.investedShort, align: "end" },
    { key: "currentCents", label: copy.valueNow, align: "end" },
    { key: "growthCents", label: copy.returnLabel, align: "end" },
    { key: "currentWeight", label: copy.weightLabel, align: "end" },
    { key: "targetBps", label: copy.targetCol, align: "end" },
    { key: "differencePp", label: copy.deviation, align: "end" },
    { key: "differenceCents", label: copy.whatToDo, align: "end" },
  ];
  function sortDirection(key: SortKey): TableSortDirection {
    return sort?.key === key ? sort.direction : false;
  }

  return (
    <Table label={label} containerDescribedBy="portfolio-table-caption" containerClassName="w-full">
      {/* The deviation help lives here, out of the header text, so the column keeps its short name and the help is still announced. */}
      <caption id="portfolio-table-caption" className="sr-only">{caption}<span id="portfolio-deviation-help"> {deviationHelp}</span></caption>
      <TableHeader sticky={false}>
        <TableRow>
          {headers.map((header) => {
            const direction = sortDirection(header.key);
            return (
              <TableHead
                key={header.key}
                align={header.align ?? "start"}
                aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
                // Header labels may wrap onto two lines at lg widths so the eight columns fit beside the Actions column.
                tone="muted"
                emphasis="medium"
                className={cn("whitespace-normal", header.className)}
                title={header.key === "differencePp" ? deviationHelp : undefined}
                aria-describedby={header.key === "differencePp" ? "portfolio-deviation-help" : undefined}
              >
                <TableSortButton direction={direction} align={header.align ?? "start"} onClick={() => toggleSort(header.key)} className="whitespace-normal">
                  {header.label}
                </TableSortButton>
              </TableHead>
            );
          })}
          {editing ? <TableHead align="end"><span className="sr-only">{copy.actions}</span></TableHead> : null}
        </TableRow>
      </TableHeader>
      <tbody>
        {sortedRows.map((row) => {
          const deviation = deviationLabel(row, fmt, copy);
          const action = actionLabel(row, fmt, copy);
          return (
            <TableRow key={row.id}>
              <TableRowHeader density="comfortable">
                {/* 11rem fits the longest sample fund name at lg without clipping; the other columns give up the width. */}
                <div className="flex min-w-44 flex-col gap-0.5">
                  {editing ? renderInput(row, "name", "table") : <span className="font-semibold [overflow-wrap:anywhere]">{row.name}</span>}
                  {editing ? renderInput(row, "code", "table") : row.code ? <span className="font-mono text-xs font-normal text-tertiary-foreground">{row.code}</span> : null}
                </div>
              </TableRowHeader>
              <TableCell align="end" tabular tone="muted">{editing ? renderInput(row, "investedCents", "table") : fmt.money(row.investedCents)}</TableCell>
              <TableCell align="end" tabular emphasis="strong">{editing ? renderInput(row, "currentCents", "table") : fmt.money(row.currentCents)}</TableCell>
              <TableCell align="end" tabular>
                <span className={cn("block font-semibold", growthTone(row.growthCents))}>{fmt.signedMoney(row.growthCents)}</span>
                <span className={cn("block text-xs", growthTone(row.growthCents))}>{row.growthPercent === null ? "—" : fmt.percent(row.growthPercent, true)}</span>
              </TableCell>
              <TableCell align="end" tabular>{row.currentWeight === null ? "—" : fmt.percent(row.currentWeight)}</TableCell>
              <TableCell align="end" tabular tone="muted">{editing ? renderInput(row, "targetBps", "table") : fmt.targetPercent(row.targetBps)}</TableCell>
              <TableCell align="end" tabular className={deviation.tone}>{deviation.text}</TableCell>
              <TableCell align="end" tabular className={action.tone}>{action.text}</TableCell>
              {editing ? <TableCell align="end" className="w-12">{renderDelete(row)}</TableCell> : null}
            </TableRow>
          );
        })}
      </tbody>
      <TableFooter sticky={false}>
        <TableRow tone="sunken">
          <TableCell emphasis="strong">{fmt.fill(copy.totalsRow, { count: rows.length, fundWord: fmt.fundWord(rows.length) })}</TableCell>
          <TableCell align="end" tabular tone="muted">{fmt.money(totals.investedCents)}</TableCell>
          <TableCell align="end" tabular emphasis="strong">{fmt.money(totals.currentCents)}</TableCell>
          <TableCell align="end" tabular>
            <span className={cn("block font-semibold", growthTone(totals.growthCents))}>{fmt.signedMoney(totals.growthCents)}</span>
            <span className={cn("block text-xs", growthTone(totals.growthCents))}>{totals.growthPercent === null ? "—" : fmt.percent(totals.growthPercent, true)}</span>
          </TableCell>
          <TableCell align="end" tabular>{totals.currentCents > 0 ? fmt.percent(100) : "—"}</TableCell>
          <TableCell align="end" tabular tone={allocationComplete ? "default" : "warning"}>{fmt.targetPercent(totals.targetBps)}</TableCell>
          <TableCell align="end" tabular>—</TableCell>
          <TableCell align="end" tabular>{transferCount > 0 ? fmt.fill("{count} {word}", { count: transferCount, word: fmt.transferWord(transferCount) }) : copy.onTarget}</TableCell>
          {editing ? <TableCell /> : null}
        </TableRow>
      </TableFooter>
    </Table>
  );
}
