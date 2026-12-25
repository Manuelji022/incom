import type { ComponentProps } from "react";

import { Input } from "@/components/primitives/input";
import { cn } from "@/lib/utils";

type DecimalInputProps = Omit<ComponentProps<typeof Input>, "type"> & {
  /** Leaves room for a unit drawn at the end of the field: `wide` for "€". */
  unitSpace?: "none" | "wide";
};

const unitSpaceClasses = {
  none: "",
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
