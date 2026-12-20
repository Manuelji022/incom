import type { ComponentProps } from "react";

import { Input } from "@/components/primitives/input";
import { cn } from "@/lib/utils";

type DecimalInputProps = Omit<ComponentProps<typeof Input>, "type"> & {
  /** Leaves room for a unit drawn at the end of the field: `wide` for "%" or "€", `narrow` for "pp". */
  unitSpace?: "none" | "narrow" | "wide";
};

const unitSpaceClasses = {
  none: "",
  narrow: "pe-10",
  wide: "pe-14",
};

function DecimalInput({ unitSpace = "none", className = "", ...props }: DecimalInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      tabular
      className={cn(unitSpaceClasses[unitSpace], className)}
    />
  );
}

export { DecimalInput };
export type { DecimalInputProps };
