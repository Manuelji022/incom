"use client";

import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";

import { useControllableState } from "@/hooks/use-controllable-state";

type Outlook = "low" | "expected" | "high";

const swatchClasses: Record<Outlook, string> = {
  low: "bg-outlook-low-solid",
  expected: "bg-outlook-expected-solid",
  high: "bg-outlook-high-solid",
};

type PickerContextValue = { name: string; value: Outlook; select: (value: Outlook) => void };
const PickerContext = createContext<PickerContextValue | null>(null);

type OutlookPickerProps = Omit<ComponentProps<"fieldset">, "onChange" | "defaultValue"> & {
  /** Group name for screen readers, e.g. "Outlook". Visually hidden. */
  label: string;
  value?: Outlook;
  defaultValue?: Outlook;
  onValueChange?: (value: Outlook) => void;
  name?: string;
  /** `sentence` spaces the options apart at every width; use it in the sentence view. */
  variant?: keyof typeof variantClasses;
  children: ReactNode;
};

/** Pick one of the three outlooks. Native radios, so arrow keys move the selection. */
const variantClasses = {
  default: "",
  // Sentence view: 8px between options at every width, on top of the segmented base.
  sentence: "gap-2",
};

function OutlookPicker({ label, value, defaultValue = "expected", onValueChange, name, variant = "default", className = "", children, ...props }: OutlookPickerProps) {
  const generatedName = useId();
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange });
  return (
    <PickerContext.Provider value={{ name: name ?? generatedName, value: current, select: setCurrent }}>
      <fieldset data-slot="outlook-picker" className={`grid grid-cols-3 gap-0 rounded-full bg-component p-1 sm:flex sm:flex-wrap sm:gap-2 sm:bg-transparent sm:p-0 ${variantClasses[variant]} ${className}`} {...props}>
        <legend className="sr-only">{label}</legend>
        {children}
      </fieldset>
    </PickerContext.Provider>
  );
}

type OutlookOptionProps = Omit<ComponentProps<"input">, "type" | "value" | "name" | "checked" | "onChange" | "children"> & {
  value: Outlook;
  /** The visible label, e.g. `Cautious <span>6%</span>`. */
  children: ReactNode;
};

function OutlookOption({ value, children, className = "", ...props }: OutlookOptionProps) {
  const context = useContext(PickerContext);
  if (!context) throw new Error("<OutlookOption> must be used inside <OutlookPicker>");
  const checked = context.value === value;
  return (
    <label data-slot="outlook-option" className={`relative cursor-pointer ${className}`}>
      <input
        {...props}
        type="radio"
        name={context.name}
        value={value}
        checked={checked}
        onChange={() => context.select(value)}
        className="peer sr-only"
      />
      <span
        className={
          // Phones: a segmented track with the dot and name above the rate. Wider screens: pills.
          "flex h-12 min-w-0 flex-wrap content-center items-center justify-center gap-x-1.5 gap-y-0 rounded-full px-1 text-label font-semibold max-[359px]:px-0.5 max-[359px]:text-caption text-secondary-foreground transition-[background-color,color,box-shadow,transform] duration-150 ease-out " +
          "bg-transparent hover:text-primary-foreground active:scale-[0.97] " +
          "peer-checked:bg-container peer-checked:text-primary-foreground peer-checked:shadow-[0_1px_2px_var(--black-a08),0_2px_8px_-2px_var(--black-a12)] " +
          "sm:h-11 sm:flex-nowrap sm:justify-start sm:gap-2 sm:whitespace-nowrap sm:ps-2 sm:pe-4 sm:font-medium sm:bg-container sm:text-primary-foreground sm:ring-1 sm:ring-border-default sm:shadow-none " +
          "sm:hover:bg-component-hover sm:peer-checked:bg-brand-solid sm:peer-checked:hover:bg-brand-solid-hover sm:peer-checked:text-on-brand-solid-foreground sm:peer-checked:ring-0 sm:peer-checked:shadow-none " +
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-border-focus " +
          "[&_[data-slot=detail]]:basis-full [&_[data-slot=detail]]:text-center [&_[data-slot=detail]]:text-caption [&_[data-slot=detail]]:tabular-nums " +
          "sm:[&_[data-slot=detail]]:basis-auto sm:[&_[data-slot=detail]]:text-label"
        }
      >
        <span aria-hidden="true" className={`size-2 shrink-0 rounded-full sm:size-7 ${swatchClasses[value]}`} />
        {children}
      </span>
    </label>
  );
}

/** Secondary text inside an option, e.g. the return rate. */
function OutlookOptionDetail(props: ComponentProps<"span">) {
  return <span data-slot="detail" {...props} />;
}

export { OutlookOption, OutlookOptionDetail, OutlookPicker };
export type { Outlook, OutlookOptionProps, OutlookPickerProps };
