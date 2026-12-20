import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type ResultFigureProps = Omit<ComponentProps<"span">, "children"> & {
  /** Already formatted for the page's locale, e.g. "€1,348,376". */
  value: string;
};

/**
 * The projected result, as large as its column allows (up to the `figure` token) and never wider.
 * Ticks into place each time `value` changes. Put it inside the heading that explains it.
 * Pass `className` with a text size (e.g. `text-[88px] md:text-[160px]`) to replace the default `text-figure` token.
 */
function ResultFigure({ value, className = "", ...props }: ResultFigureProps) {
  // Tabular digits with separators measure about 0.53em per character (0.5 clips "€1,348,376" at 320). Shrink below the token when the column is narrower.
  const fit = `min(1em, calc(100cqi / ${(Math.max(value.length, 1) * 0.55).toFixed(2)}))`;
  return (
    <span data-slot="result-figure" className={`block @container ${className || "text-figure"}`} {...props}>
      <span className="block overflow-hidden" style={{ fontSize: fit }}>
        <span key={value} className="result-figure-tick inline-block tabular-nums">
          {value}
        </span>
      </span>
    </span>
  );
}

export { ResultFigure };
export type { ResultFigureProps };
