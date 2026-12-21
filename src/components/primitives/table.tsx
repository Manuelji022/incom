import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { cn } from "@/lib/utils";

type TableAlign = "start" | "center" | "end";

const alignClasses: Record<TableAlign, string> = {
  start: "text-start",
  center: "text-center",
  end: "text-end",
};

// Sticky cells sit above scrolling cells and keep an opaque background so content
// does not bleed through. The edge rule marks where the frozen column ends.
const stickyStartClasses = "sticky start-0 border-e border-e-border-default";

type TableCellTone = "default" | "muted" | "warning";
type TableCellEmphasis = "default" | "medium" | "strong";

const toneClasses: Record<TableCellTone, string> = {
  default: "",
  muted: "text-secondary-foreground",
  warning: "text-warning-foreground",
};

const emphasisClasses: Record<TableCellEmphasis, string> = {
  default: "",
  medium: "font-medium",
  strong: "font-semibold",
};

type TableProps = ComponentProps<"table"> & {
  /** Accessible name for the scrollable region, announced to keyboard and screen reader users. */
  label?: string;
  labelledBy?: string;
  variant?: "default" | "simple" | "schedule";
  containerClassName?: string;
  containerDescribedBy?: string;
};

function Table({ label, labelledBy, variant = "default", containerClassName, containerDescribedBy, className, ...props }: TableProps) {
  return (
    <div
      data-slot="table-container"
      role="region"
      aria-label={label}
      aria-labelledby={labelledBy}
      tabIndex={0}
      className={cn(
        "relative max-w-full overflow-auto rounded-xl border",
        variant === "default" && "overscroll-contain border-border-default bg-container contain-paint",
        // The schedule frame is a quieter, smaller-radius box for long year-by-year tables.
        variant === "schedule" && "rounded-md border-border-subtle focus-visible:outline-offset-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus",
        containerClassName,
      )}
      aria-describedby={containerDescribedBy}
    >
      <table
        data-slot="table"
        // Separate borders stay attached to sticky cells when the table scrolls.
        className={cn(
          "w-full text-sm",
          variant === "default" && "border-separate border-spacing-0 text-primary-foreground",
          variant === "schedule" && "tabular-nums",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function TableCaption({ className = "", ...props }: ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("sr-only", className)} {...props} />;
}

function TableHeader({ sticky = true, className = "", ...props }: ComponentProps<"thead"> & { sticky?: boolean }) {
  return (
    <thead
      data-slot="table-header"
      className={cn(sticky && "sticky top-0 z-(--z-sticky)","[&_th]:bg-component-active [&_th]:border-b-border-strong", className)}
      {...props}
    />
  );
}

function TableBody({ className = "", ...props }: ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&>tr:last-child>*]:border-b-0", className)}
      {...props}
    />
  );
}

function TableFooter({ sticky = true, className = "", ...props }: ComponentProps<"tfoot"> & { sticky?: boolean }) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        sticky && "sticky bottom-0 z-(--z-sticky)",
        "[&_td]:bg-component-active [&_th]:bg-component-active [&_tr>*]:border-t-2 [&_tr>*]:border-b-0 [&_tr>*]:border-t-border-strong [&_tr>*]:font-semibold [&_tr>*]:text-primary-foreground",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ tone = "default", className = "", ...props }: ComponentProps<"tr"> & { tone?: "default" | "sunken" }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "group/row align-middle",
        // Cells own the background so sticky cells follow the row hover state.
        "[&>td]:bg-container [&>th]:bg-container hover:[&>td]:bg-component hover:[&>th]:bg-component",
        tone === "sunken" && "bg-sunken",
        className,
      )}
      {...props}
    />
  );
}

type TableCellLayoutProps = {
  align?: TableAlign;
  /** Freeze the cell at the inline-start edge while the table scrolls horizontally. */
  sticky?: boolean;
  /** Draw a divider at the inline-start edge to separate column groups. */
  divider?: boolean;
  numeric?: boolean;
  /** Muted or warning text colour for the cell's content. */
  tone?: TableCellTone;
  /** Font weight of the cell's content; `strong` for totals and fund names. */
  emphasis?: TableCellEmphasis;
  /** Tabular digits without the no-wrap rule that `numeric` adds. */
  tabular?: boolean;
};

function cellLayoutClasses({ align = "start", sticky, divider, numeric, tone = "default", emphasis = "default", tabular }: TableCellLayoutProps) {
  return cn(
    alignClasses[align],
    tabular && "tabular-nums",
    toneClasses[tone],
    emphasisClasses[emphasis],
    numeric && "tabular-nums whitespace-nowrap",
    divider && "border-s border-s-border-default",
    sticky && stickyStartClasses,
  );
}

type TableHeadProps = Omit<ComponentProps<"th">, "align"> &
  TableCellLayoutProps & {
    /** `group` renders the band above a set of related columns. */
    variant?: "column" | "group";
  };

function TableHead({
  align = "start",
  sticky,
  divider,
  numeric,
  tone,
  emphasis,
  tabular,
  variant = "column",
  className = "",
  ...props
}: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      data-variant={variant}
      className={cn(
        "border-b border-b-border-default px-3 align-bottom whitespace-nowrap",
        variant === "group"
          ? "pt-2.5 pb-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-secondary-foreground uppercase"
          : "py-2 text-xs font-semibold text-primary-foreground",
        cellLayoutClasses({ align, sticky, divider, numeric, tone, emphasis, tabular }),
        sticky && "z-(--z-raised)",
        className,
      )}
      {...props}
    />
  );
}

type TableCellProps = Omit<ComponentProps<"td">, "align"> & TableCellLayoutProps;

function TableCell({ align = "start", sticky, divider, numeric, tone, emphasis, tabular, className = "", ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "border-b border-b-border-default px-3 py-2.5 transition-colors",
        cellLayoutClasses({ align, sticky, divider, numeric, tone, emphasis, tabular }),
        sticky && "z-(--z-raised)",
        className,
      )}
      {...props}
    />
  );
}

/** A body cell that names its row, e.g. the fund name. Renders a `th[scope=row]`. `comfortable` adds the taller row padding used by the portfolio table. */
function TableRowHeader({
  align = "start",
  sticky,
  divider,
  numeric,
  density = "default",
  className = "",
  ...props
}: Omit<ComponentProps<"th">, "align"> & TableCellLayoutProps & { density?: "default" | "comfortable" }) {
  return (
    <th
      data-slot="table-row-header"
      scope="row"
      className={cn(
        "border-b border-b-border-default px-3 font-medium transition-colors",
        density === "comfortable" ? "py-4" : "py-2.5",
        cellLayoutClasses({ align, sticky, divider, numeric }),
        sticky && "z-(--z-raised)",
        className,
      )}
      {...props}
    />
  );
}

type TableSortDirection = "asc" | "desc" | false;

function SortIcon({ direction }: { direction: TableSortDirection }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0">
      {direction === "asc" ? <path d="M8 12.5v-9m-3.5 3.5L8 3.5 11.5 7" /> : null}
      {direction === "desc" ? <path d="M8 3.5v9m-3.5-3.5L8 12.5 11.5 9" /> : null}
      {direction === false ? <path d="m5 6 3-3 3 3m-6 4 3 3 3-3" /> : null}
    </svg>
  );
}

type TableSortButtonProps = Omit<ComponentProps<"button">, "children"> & {
  children: ReactNode;
  direction: TableSortDirection;
  align?: TableAlign;
};

/**
 * Header button that toggles sorting. The idle indicator only appears on hover or
 * keyboard focus for devices that can hover, so narrow touch layouts stay clean;
 * the active direction is always shown.
 */
function TableSortButton({ children, direction, align = "start", className = "", type = "button", ...props }: TableSortButtonProps) {
  return (
    <Button
      variant="unstyled"
      data-slot="table-sort-button"
      type={type}
      className={cn(
        // 40px tall on desktop; on touch the 32px box keeps an invisible 40px hit area.
        "group/sort relative -mx-1.5 inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-sm px-1.5 whitespace-nowrap text-inherit transition-colors md:min-h-10",
        "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-1 pointer-coarse:before:content-['']",
        "hover:bg-transparent-hover hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-border-focus",
        direction && "text-primary-foreground",
        align === "end" && "flex-row-reverse",
        className,
      )}
      {...props}
    >
      <span>{children}</span>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex",
          direction
            ? "text-brand-foreground"
            : "hidden text-tertiary-foreground opacity-0 transition-opacity [@media(hover:hover)]:inline-flex group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100",
        )}
      >
        <SortIcon direction={direction} />
      </span>
    </Button>
  );
}

type TableCellInputProps = Omit<ComponentProps<"input">, "type"> & {
  align?: TableAlign;
  /** Opens the decimal keypad on touch devices. */
  numeric?: boolean;
  /** `strong` for fund names, `code` for fund codes (small monospace caps). */
  typeface?: "default" | "strong" | "code";
};

const typefaceClasses = {
  default: "",
  strong: "font-semibold",
  // Touch gets 16px (iOS zooms on focus of smaller inputs); the desktop 12px applies to fine pointers only.
  code: "font-mono text-base uppercase pointer-fine:text-xs",
};

/** Borderless input that edits a value in place; it reveals its frame on hover and focus. */
function TableCellInput({ align = "start", numeric = false, typeface = "default", className = "", ...props }: TableCellInputProps) {
  return (
    <Input
      variant="bare"
      data-slot="table-cell-input"
      type="text"
      inputMode={numeric ? "decimal" : undefined}
      className={cn(
        // Fills its column; on desktop it bleeds 8px so its text lines up with the header while the frame hangs outside.
        "h-9 w-full min-w-0 rounded-md border border-transparent bg-transparent px-0 text-base text-inherit pointer-fine:text-sm transition-colors md:-mx-2 md:w-[calc(100%+1rem)] md:px-2",
        "hover:border-border-default hover:bg-container focus-visible:border-brand-border-focus focus-visible:bg-container focus-visible:ring-2 focus-visible:ring-brand-border-focus/30 focus-visible:outline-none",
        "aria-invalid:border-danger-border-default aria-invalid:bg-danger-subtle",
        numeric && "tabular-nums",
        alignClasses[align],
        typefaceClasses[typeface],
        className,
      )}
      {...props}
    />
  );
}

function TableEmpty({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="table-empty"
      className={cn(
        "rounded-xl border border-dashed border-border-default bg-container px-6 py-12 text-center text-sm text-secondary-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Table,
  TableSortButton,
  TableBody,
  TableCaption,
  TableCell,
  TableCellInput,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableRowHeader,
};
export type { TableAlign, TableCellInputProps, TableSortDirection };
