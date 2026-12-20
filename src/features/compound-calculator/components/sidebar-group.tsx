import { useId, type ReactNode } from "react";

/** A labelled group of target-planner fields. Heading and region share one id, so screen readers announce the group. */
export function SidebarGroup({
  title,
  as: Heading = "h3",
  className = "",
  action,
  children,
}: {
  title: string;
  as?: "h2" | "h3";
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const heading = (
    <Heading id={titleId} className="text-xs font-medium uppercase leading-5 tracking-[0.08em] text-secondary-foreground">
      {title}
    </Heading>
  );
  return (
    <section aria-labelledby={titleId} className={className}>
      {action ? <div className="flex min-h-8 items-center justify-between gap-3">{heading}{action}</div> : heading}
      {children}
    </section>
  );
}
