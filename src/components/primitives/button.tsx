import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const variantClasses = {
  default:
    "border-transparent bg-brand-solid text-on-brand-solid-foreground hover:bg-brand-solid-hover active:bg-brand-solid-active",
  outline:
    "border border-border-default bg-container text-primary-foreground hover:bg-component-hover active:bg-component-active",
  secondary:
    "border-transparent bg-component text-primary-foreground hover:bg-component-hover active:bg-component-active",
  ghost:
    "border-transparent bg-transparent text-primary-foreground hover:bg-transparent-hover active:bg-transparent-active",
  destructive:
    "border-transparent bg-danger-solid text-on-danger-solid-foreground hover:bg-danger-solid-hover active:bg-danger-solid-active",
  // Icon button with touch-sized hit area and a press scale; used for the theme switch.
  "ghost-press":
    "border-transparent bg-transparent text-primary-foreground transition-[color,background-color,transform] duration-150 ease-out hover:bg-transparent-hover active:bg-transparent-active active:scale-[0.97] motion-reduce:transition-none",
  // Ghost icon button that reads as secondary text and turns danger on hover, e.g. the row delete control.
  "ghost-danger":
    "border-transparent bg-transparent text-secondary-foreground hover:bg-transparent-hover hover:text-danger-foreground active:bg-transparent-active",
};

const sizeClasses = {
  default: "min-h-10 pointer-coarse:min-h-11 gap-2 rounded-md px-4 py-2 text-sm font-medium",
  xs: "min-h-7 gap-1 rounded-sm px-2 py-1 text-xs font-medium",
  // Wider text button for the sheet trigger.
  wide: "min-h-10 pointer-coarse:min-h-11 gap-2 rounded-md px-5 py-2 text-sm font-medium",
  // Fully rounded wide button used in the sheet header.
  pill: "min-h-10 pointer-coarse:min-h-11 gap-2 rounded-full px-5 py-2 text-sm font-medium",
  // 44px pill, the size of the other round controls on the projection page.
  "pill-lg": "min-h-11 gap-2 rounded-full px-5 py-2 text-sm font-medium",
  icon: "size-10 rounded-md",
  "icon-xs": "size-7 rounded-sm",
  "icon-sm": "size-8 rounded-md",
  // 44px touch target on small screens, 32px box from sm with an invisible 5px hit-area extension.
  "icon-touch": "size-8 rounded-md min-h-11 min-w-11 sm:min-h-8 sm:min-w-8",
};

const buttonVariants = cva(
  [
    "group/button inline-flex min-w-0 shrink-0 cursor-pointer items-center justify-center whitespace-normal border transition-colors",
    "focus-visible:ring-2 focus-visible:ring-brand-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: { variant: variantClasses, size: sizeClasses },
    defaultVariants: { variant: "default", size: "default" },
  },
);

// These variants own the complete surface, so they don't inherit the default
// button padding, hover background, or focus ring.
const standaloneVariants = {
  // The ::before layer is an invisible hit-area extension: the visual box stays at Paper's size.
  language: "relative min-h-10 rounded-sm px-2 py-2 pointer-coarse:px-2.5 text-secondary-foreground underline-offset-4 hover:underline aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus before:absolute before:inset-y-[-2px] before:content-['']",
  menu: "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus",
  // The ::before layer extends the hit area to at least 44px tall (and a matching width) without changing the text box or its look.
  "inline-link": "relative underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus before:absolute before:-inset-3 before:content-['']",
  unstyled: "",
};

type StandardButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
type ButtonVariant = StandardButtonVariant | keyof typeof standaloneVariants;
type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

function isStandaloneVariant(variant: ButtonVariant): variant is keyof typeof standaloneVariants {
  return Object.hasOwn(standaloneVariants, variant);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
};

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  const styles = isStandaloneVariant(variant) ? standaloneVariants[variant] : buttonVariants({ variant, size });

  return (
    <Component
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(styles, className)}
      type={type ?? (asChild ? undefined : "button")}
      {...props}
    />
  );
}

export { Button };
