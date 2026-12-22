import type { ComponentProps } from "react";


// Paper's figure sizes: the default token, the compact result that steps down on small screens, and the display size of the wealth header.
const sizeClasses = {
  figure: "text-figure",
  compact: "text-[3.75rem] sm:text-figure",
  display: "text-[88px]/[81px] font-semibold tracking-[-0.055em] text-primary-foreground md:text-[160px]/[147px]",
};

type ResultFigureProps = Omit<ComponentProps<"span">, "children"> & {
  /** Already formatted for the page's locale, e.g. "€1,348,376". */
  value: string;
  size?: keyof typeof sizeClasses;
  /**
   * `column` (default) fills its column and shrinks to fit it. `inline` is only as wide as its digits, so text can follow
   * the figure on the same line; put `@container` on the row that holds it.
   */
  fit?: "column" | "inline";
};

/**
 * The projected result, as large as its column allows (up to the `figure` token) and never wider.
 * Ticks into place each time `value` changes. Put it inside the heading that explains it.
 * Choose a `size` for the Paper figure size; `className` adds layout only.
 */
function ResultFigure({ value, size = "figure", fit = "column", className = "", ...props }: ResultFigureProps) {
  // Tabular digits with separators measure about 0.53em per character (0.5 clips "€1,348,376" at 320). Shrink below the token when the column is narrower.
  const fontSize = `min(1em, calc(100cqi / ${(Math.max(value.length, 1) * 0.55).toFixed(2)}))`;
  return (
    <span data-slot="result-figure" className={`block ${fit === "column" ? "@container" : ""} ${sizeClasses[size]} ${className}`} {...props}>
      {/* The tight tracking pulls the last glyph past an inline box; the padding keeps it from being clipped. */}
      <span className={`block overflow-hidden ${fit === "inline" ? "pe-[0.055em]" : ""}`} style={{ fontSize }}>
        <span key={value} className="result-figure-tick inline-block tabular-nums">
          {value}
        </span>
      </span>
    </span>
  );
}

export { ResultFigure };
export type { ResultFigureProps };
