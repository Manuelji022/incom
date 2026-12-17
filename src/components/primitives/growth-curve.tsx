import type { ComponentProps } from "react";

type GrowthCurveProps = Omit<ComponentProps<"svg">, "children" | "values"> & {
  /** One value per point, evenly spaced left to right (e.g. balance per year). */
  data: readonly number[];
  /** Top of the scale. Pass the highest value across all outlooks so curves compare honestly. */
  max?: number;
};

const W = 800;
const H = 260;

/**
 * Area and line drawn in `currentColor`; draws itself in on mount.
 * Decorative by default (aria-hidden): give the numbers as text nearby.
 * Re-key it to replay the draw, e.g. when the outlook changes.
 */
function GrowthCurve({ data, max, className = "", ...props }: GrowthCurveProps) {
  const top = Math.max(max ?? 0, ...data, 1);
  const span = Math.max(data.length - 1, 1);
  const line = data.map((v, i) => `${i ? "L" : "M"}${((i / span) * W).toFixed(2)},${(H - (v / top) * H).toFixed(2)}`).join(" ");
  return (
    <svg data-slot="growth-curve" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" overflow="visible" aria-hidden="true" className={className} {...props}>
      <path d={`${line} L${W},${H} L0,${H} Z`} fill="currentColor" fillOpacity={0.14} />
      <path className="growth-curve-draw" d={line} pathLength={1} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export { GrowthCurve };
export type { GrowthCurveProps };
