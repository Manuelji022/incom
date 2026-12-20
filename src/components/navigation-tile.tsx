import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// One destination in the Telón menu: a small preview on top, label and detail below,
// then an arrow or the "Estás aquí" badge for the page the user is on.
export function NavTile({
  href,
  label,
  detail,
  current,
  currentLabel,
  preview,
  onNavigate,
}: {
  href: string;
  label: string;
  detail: string;
  current: boolean;
  currentLabel: string;
  preview: ReactNode;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onNavigate={onNavigate}
      aria-current={current ? "page" : undefined}
      className={cn(
        "group flex h-full min-h-[216px] flex-col justify-between gap-6 rounded-card bg-card p-6 transition-shadow duration-200 ease-out motion-reduce:transition-none",
        "shadow-[0_0_0_1px_var(--color-border-subtle),0_8px_24px_-12px_var(--color-border-default)]",
        "hover:shadow-[0_0_0_1px_var(--color-border-subtle),0_16px_48px_-12px_var(--color-control-border)]",
        "focus-visible:shadow-[0_0_0_2px_var(--color-page),0_0_0_4px_var(--color-primary-foreground)]",
        current && "shadow-[0_0_0_2px_var(--color-positive-foreground),0_8px_24px_-12px_var(--color-border-default)]",
      )}
    >
      {preview}
      <span className="flex items-end justify-between gap-4">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-title leading-[26px] font-semibold tracking-[-0.02em] text-primary-foreground">{label}</span>
          <span className="text-body-sm leading-[22px] font-medium text-secondary-foreground">{detail}</span>
        </span>
        {current ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-sunken px-2.5 py-1 whitespace-nowrap">
            <span aria-hidden="true" className="size-2 rounded-full bg-positive-foreground" />
            <span className="text-caption leading-[18px] font-semibold text-positive-foreground">{currentLabel}</span>
          </span>
        ) : (
          <svg aria-hidden="true" className="mb-1 size-5 shrink-0 text-tertiary-foreground transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary-foreground motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 19 19 5M7 5h12v12" />
          </svg>
        )}
      </span>
    </Link>
  );
}

// Decorative glimpses of each destination, built from real stored numbers.
export function ProjectionPreview({ text, value }: { text: string | null; value: string | null }) {
  return (
    <span className="flex h-20 w-full flex-col justify-end gap-2">
      <span className="text-caption leading-[18px] font-medium text-secondary-foreground">{text}</span>
      {value ? (
        <span className="text-stat leading-[30px] font-semibold tracking-[-0.03em] text-primary-foreground tabular-nums underline decoration-outlook-high-marker decoration-[6px] underline-offset-[3px]">
          {value}
        </span>
      ) : null}
    </span>
  );
}

// Without a saved projection there is no curve to draw, so show only the empty baseline.
export function CurvePreview({ points }: { points: number[] | null }) {
  if (!points) {
    return <span aria-hidden="true" className="block h-20 w-full"><span className="mt-[79px] block h-px w-full bg-border-default" /></span>;
  }
  const max = Math.max(...points, 1);
  const last = Math.max(points.length - 1, 1);
  const coords = points.map((value, index) => [(index / last) * 200, 76 - (value / max) * 72] as const);
  const line = coords.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L200 80 L0 80 Z`;
  return (
    <svg aria-hidden="true" className="h-20 w-full" viewBox="0 0 200 80" preserveAspectRatio="none">
      <path d={area} className="fill-outlook-expected-solid/25" />
      <path d={line} fill="none" className="stroke-outlook-expected-solid" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function BalancePreview({ text, weights }: { text: string; weights: number[] }) {
  const opacities = [1, 0.59, 0.18];
  // Keep three visible segments; anything beyond the third merges into it.
  const segments = weights.length > 3
    ? [...weights.slice(0, 2), weights.slice(2).reduce((sum, weight) => sum + weight, 0)]
    : weights;
  return (
    <span className="flex h-20 w-full flex-col justify-end gap-2">
      <span className="text-caption leading-[18px] font-medium text-secondary-foreground">{text}</span>
      <span className="flex h-7 gap-0.5 overflow-hidden rounded-lg bg-page">
        {segments.map((weight, index) => (
          <span
            key={index}
            className="bg-outlook-expected-solid"
            style={{ flexGrow: weight, flexBasis: 0, opacity: opacities[index] ?? 0.18 }}
          />
        ))}
      </span>
    </span>
  );
}
