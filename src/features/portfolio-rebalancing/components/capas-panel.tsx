import { useLayoutEffect, useRef, useState } from "react";

import type { PortfolioRow } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";

type Layer = { id: string; name: string; weight: number };

/** Today's weights (from the current values) and the targets, as the two sides of the comparison. */
function layersFor(rows: PortfolioRow[], side: "today" | "after"): Layer[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    weight: side === "today" ? row.currentWeight ?? 0 : row.targetBps / 100,
  }));
}

/** Layer tone by size: the largest layer is solid, the next is mid, the rest are light. */
function toneClasses(weights: number[]) {
  const sorted = [...weights].sort((a, b) => b - a);
  return (weight: number) => {
    const rank = sorted.indexOf(weight);
    if (rank === 0) return { surface: "bg-outlook-high-on-solid", text: "text-outlook-low-on-solid" };
    if (rank === 1) return { surface: "bg-[color-mix(in_srgb,var(--color-outlook-low-on-solid)_59%,transparent)]", text: "text-outlook-high-on-solid" };
    return { surface: "bg-[color-mix(in_srgb,var(--color-outlook-low-on-solid)_18%,transparent)]", text: "text-outlook-high-on-solid" };
  };
}

type CapasPanelProps = {
  rows: PortfolioRow[];
  currentCents: number;
  transferCount: number;
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
};

/** Green panel comparing the fund mix today and after the plan: each layer's height (desktop) or width (mobile) is its weight. */
export function CapasPanel({ rows, currentCents, transferCount, copy, fmt }: CapasPanelProps) {
  const today = layersFor(rows, "today");
  const after = layersFor(rows, "after");
  const todayTone = toneClasses(today.map((layer) => layer.weight));
  const afterTone = toneClasses(after.map((layer) => layer.weight));
  // The jar stacks the largest weight at the bottom, so list the layers from top to bottom in reverse.
  const jarOrder = (layers: Layer[]) => [...layers].reverse();
  const amount = fmt.money(currentCents);

  return (
    <section aria-labelledby="portfolio-capas-title" className="rounded-panel bg-outlook-expected-solid text-outlook-expected-on-solid">
      <h2 id="portfolio-capas-title" className="sr-only">{copy.capas}</h2>

      {/* Desktop: two jars side by side. */}
      <div className="hidden items-center justify-center gap-8 p-10 md:flex">
        <Jar label={copy.today} amount={amount} layers={jarOrder(today)} tone={todayTone} fmt={fmt} />
        <Jar label={copy.after} amount={amount} layers={jarOrder(after)} tone={afterTone} fmt={fmt} />
      </div>

      {/* Mobile: two horizontal bars with the same weights. */}
      <div className="flex flex-col gap-4 p-5 lg:hidden">
        <p className="text-sm/5 font-medium text-pretty">{fmt.fill(copy.capasHint, { count: transferCount, transferWord: fmt.transferWord(transferCount) })}</p>
        <Bar label={copy.today} layers={today} tone={todayTone} fmt={fmt} />
        <Bar label={copy.after} layers={after} tone={afterTone} fmt={fmt} />
      </div>
    </section>
  );
}

function Jar({ label, amount, layers, tone, fmt }: { label: string; amount: string; layers: Layer[]; tone: (weight: number) => { surface: string; text: string }; fmt: PortfolioFormat }) {
  return (
    <div className="flex w-60 shrink-0 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="text-sm/5 font-semibold">{label}</span>
        <span className="text-sm/5 font-medium tabular-nums opacity-90">{amount}</span>
      </div>
      <div className="flex h-100 flex-col gap-1 rounded-[28px] border-2 border-[color-mix(in_srgb,var(--color-outlook-expected-on-solid)_30%,transparent)] p-1.5">
        {layers.filter((layer) => layer.weight > 0).map((layer) => {
          const classes = tone(layer.weight);
          return (
            <div
              key={layer.id}
              title={layer.name}
              className={`flex min-h-7 shrink-0 items-center justify-between gap-2 rounded-[22px] px-3 text-xs/4 font-semibold ${classes.surface} ${classes.text}`}
              style={{ flexGrow: layer.weight, flexBasis: 0 }}
            >
              <span className="min-w-0 truncate">{layer.name}</span>
              <span className="shrink-0 tabular-nums">{fmt.percent(layer.weight)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Bar({ label, layers, tone, fmt }: { label: string; layers: Layer[]; tone: (weight: number) => { surface: string; text: string }; fmt: PortfolioFormat }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-[13px]/4 font-semibold">{label}</span>
      <div className="flex h-10 min-w-0 flex-1 gap-0.5 overflow-hidden rounded-[10px]">
        {layers.filter((layer) => layer.weight > 0).map((layer) => (
          <BarSegment key={layer.id} layer={layer} classes={tone(layer.weight)} fmt={fmt} />
        ))}
      </div>
    </div>
  );
}

/**
 * One bar segment. The visible percentage is shown only when it fits inside the segment, measured on
 * every resize; otherwise it is hidden (not clipped). The name and the percentage always stay in the
 * accessible name, so the hidden figure is still announced.
 */
function BarSegment({ layer, classes, fmt }: { layer: Layer; classes: { surface: string; text: string }; fmt: PortfolioFormat }) {
  const segmentRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(false);
  const percent = fmt.percent(layer.weight);

  useLayoutEffect(() => {
    const segment = segmentRef.current;
    const label = labelRef.current;
    if (!segment || !label) return;
    // The label is laid out even when hidden, so its natural width is always available to compare.
    const measure = () => setFits(label.offsetWidth <= segment.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(segment);
    return () => observer.disconnect();
  }, [percent]);

  return (
    <div
      ref={segmentRef}
      title={layer.name}
      className={`flex min-w-0 items-center justify-center overflow-hidden text-[13px]/4 font-semibold tabular-nums ${classes.surface} ${classes.text}`}
      style={{ flexGrow: layer.weight, flexBasis: 0 }}
    >
      <span className="sr-only">{layer.name}, {percent}</span>
      <span ref={labelRef} aria-hidden="true" className={`whitespace-nowrap${fits ? "" : " invisible"}`}>{percent}</span>
    </div>
  );
}
