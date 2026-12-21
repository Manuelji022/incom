"use client";

import type { AriaAttributes, ComponentProps } from "react";
import { Slider as SliderPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

type SliderProps = Pick<ComponentProps<typeof SliderPrimitive.Root>,
  "className" | "disabled" | "min" | "max" | "name" | "step"
> & AriaAttributes & {
  id?: string;
  value: number;
  onValueChange: (value: number) => void;
};

export function Slider({
  className,
  disabled,
  min = 0,
  max = 100,
  name,
  step,
  value,
  onValueChange,
  ...thumbProps
}: SliderProps) {
  const sliderValue = Math.min(max, Math.max(min, value));

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={[sliderValue]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      name={name}
      onValueChange={([nextValue]) => onValueChange(nextValue)}
      className={cn(
        "group/slider relative flex h-11 w-full touch-none cursor-pointer items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
    >
      <SliderPrimitive.Track data-slot="slider-track" className="relative h-1 grow overflow-hidden rounded-full bg-border-strong forced-colors:border">
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-brand-solid forced-colors:bg-[Highlight]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        className="block size-5 rounded-full border-2 border-container bg-brand-solid shadow-[0_0_0_1px_var(--brand-solid)] group-hover/slider:bg-brand-solid-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus forced-colors:border-[ButtonText]"
        {...thumbProps}
      />
    </SliderPrimitive.Root>
  );
}
