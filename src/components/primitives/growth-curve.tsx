import type { ComponentProps } from "react";

type GrowthCurveProps = Omit<ComponentProps<"svg">, "children" | "values"> & {
  /** One value per point, evenly spaced left to right (e.g. balance per year). */
  data: readonly number[];
  /** Top of the scale. Pass the highest value across all outlooks so curves compare honestly. */
  max?: number;
  /** The part of each value that was put in. Draws it as a darker layer under the growth. */
  base?: readonly number[];
};

const W = 800;
const H = 260;

/**
 * Area and line drawn in `currentColor`; draws itself in on mount.
 * Decorative by default (aria-hidden): give the numbers as text nearby.
 * Re-key it to replay the draw, e.g. when the outlook changes.
 */
function GrowthCurve({ data, max, base, className = "", ...props }: GrowthCurveProps) {
  const top = Math.max(max ?? 0, ...data, 1);
  const span = Math.max(data.length - 1, 1);
  const coordinates = (values: readonly number[]) => values.map((v, i) => `${((i / span) * W).toFixed(2)},${(H - (v / top) * H).toFixed(2)}`);
  // Backwards continues an open path, to close the band between two series.
  const trace = (values: readonly number[], backwards = false) =>
    backwards ? `L${coordinates(values).reverse().join(" L")}` : `M${coordinates(values).join(" L")}`;
  const line = trace(data);
  return (
    <svg data-slot="growth-curve" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" overflow="visible" aria-hidden="true" className={className} {...props}>
      {base ? (
        <>
          <path d={`${line} ${trace(base, true)} Z`} fill="var(--black-a20)" />
          <path data-slot="growth-curve-base" d={`${trace(base)} L${W},${H} L0,${H} Z`} fill="var(--black-a50)" />
        </>
      ) : (
        <path d={`${line} L${W},${H} L0,${H} Z`} fill="currentColor" fillOpacity={0.14} />
      )}
      <path className="growth-curve-draw" d={line} pathLength={1} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export { GrowthCurve };
export type { GrowthCurveProps };
