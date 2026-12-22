"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import { Stepper } from "@/components/primitives/stepper";
import { cn } from "@/lib/utils";

type Tone = "low" | "expected" | "high";

/** Button and label templates. `{label}` is replaced with the value's name, so translations can reorder it. */
type Messages = {
  done: string;
  next: string;
  decrease: string;
  increase: string;
};

const defaultMessages: Messages = {
  done: "Done",
  next: "Next",
  decrease: "Decrease {label}",
  increase: "Increase {label}",
};

const fill = (template: string, label: string) => template.replace("{label}", label.toLowerCase());

// Static strings so Tailwind can see them. Each token's marker reads the variable.
const toneClasses: Record<Tone, string> = {
  low: "[--sentence-tone:var(--outlook-low-marker)]",
  expected: "[--sentence-tone:var(--outlook-expected-marker)]",
  high: "[--sentence-tone:var(--outlook-high-marker)]",
};
// The value text stays ink; the outlook colour is a thick marker under it. An error swaps the marker
// for a thin danger rule and colours the text, so it never reads as an outlook colour.
const tokenMarker = (error?: string) =>
  error ? "text-danger-foreground after:h-[0.07em] after:bg-danger-foreground" : "after:h-[0.2em] after:bg-(--sentence-tone)";

type SentenceContextValue = {
  coarse: boolean;
  openId: string | null;
  open: (id: string) => void;
  close: () => void;
  messages: Messages;
};

const SentenceContext = createContext<SentenceContextValue | null>(null);

function useSentence(part: string) {
  const context = useContext(SentenceContext);
  if (!context) throw new Error(`<${part}> must be used inside <EditableSentence>`);
  return context;
}

function subscribePointer(callback: () => void) {
  const query = window.matchMedia("(pointer: coarse)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** The values Next can move to. Scoped to the page's own <main>: a calculator hidden beside it has values too. */
const editableValues = (id: string) =>
  Array.from((document.getElementById(id)?.closest("main") ?? document).querySelectorAll<HTMLButtonElement>("[data-editable-value]"));

/** True on touch-first devices. Server render assumes a fine pointer. */
function useCoarsePointer() {
  return useSyncExternalStore(
    subscribePointer,
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

// Shared look of an editable value: a marker under the whole value (€ and % included), drawn behind the glyphs
// and above the hover tint (isolate keeps the -z marker inside the box). Tight leading so the marker hugs the glyphs.
const tokenBox =
  "relative isolate inline-flex items-baseline whitespace-nowrap rounded-sm px-[0.08em] leading-none bg-transparent " +
  "transition-[background-color,color] duration-150 ease-out touch-manipulation hover:bg-transparent-hover " +
  "after:pointer-events-none after:absolute after:inset-x-[0.08em] after:bottom-0 after:-z-10 " +
  "after:transition-[background-color] after:duration-(--duration-recolor) after:ease-out " +
  // Invisible hit area: 28px tall for a fine pointer (29.92px line pitch), 44px on touch, where the lines open up to match.
  "before:absolute before:-inset-x-2.5 before:-inset-y-[3px] pointer-coarse:before:-inset-y-[11px] before:content-['']";
// Paper's assumptions chip: a gray pill, 44px tall (36px on small screens with a fine pointer), 12px side padding, text in the row's ink.
// It keeps the value's own colour for errors (no marker) so an invalid chip reads as danger without an outlook tint.
const pillBox = (error?: string) =>
  cn(
    "relative inline-flex h-9 items-center align-middle whitespace-nowrap rounded-full bg-component px-3 text-primary-foreground pointer-coarse:h-11 sm:h-11",
    "transition-colors duration-150 ease-out touch-manipulation hover:bg-component-hover active:bg-component-active",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus",
    error && "bg-danger-subtle text-danger-foreground",
  );
const focusSelf = "focus-visible:bg-transparent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus";

// Paper's three sentence sizes: the hero result sentence, the smaller assumptions paragraph, and the caption note.
const variantClasses = {
  hero: "text-[22px] leading-[1.36] font-semibold tracking-[-0.01em] sm:text-sentence sm:tracking-[-0.035em] pointer-coarse:leading-[2]",
  assumptions: "text-[15px] leading-[1.5] font-semibold tracking-[-0.01em] text-secondary-foreground sm:text-title sm:leading-[1.4] pointer-coarse:leading-[48px]",
  // Touch only: a 44px line pitch leaves room for the 44px hit area of the inline values (the fine-pointer pitch stays as Paper draws it).
  note: "text-caption leading-[19px] font-medium text-secondary-foreground pointer-coarse:leading-[44px]",
};

type EditableSentenceProps = ComponentProps<"p"> & {
  /** Colours the marker under each editable value; match it to the selected outlook. */
  tone?: Tone;
  /** Which Paper sentence size to draw; omit for the default sentence. */
  variant?: keyof typeof variantClasses;
  messages?: Partial<Messages>;
};

/**
 * A sentence whose values are the inputs: "Start with €40,000, add €1,000 every month…".
 * Every value is a button. Activating one opens a stepper card: a popover beside the value with a pointer,
 * a bottom sheet with Next and Done on touch. Escape, Done or a tap outside closes it and returns focus.
 */
function EditableSentence({ tone = "expected", variant, messages, className = "", children, ...props }: EditableSentenceProps) {
  const coarse = useCoarsePointer();
  const [openId, setOpenId] = useState<string | null>(null);
  const trigger = useRef<string | null>(null);
  const open = useCallback((id: string) => {
    setOpenId((current) => (current === id ? null : id));
  }, []);
  const close = useCallback(() => {
    const returnTo = trigger.current;
    setOpenId(null);
    if (returnTo) document.getElementById(returnTo)?.focus();
  }, []);

  // Remember which value opened, so focus can return to it after the card closes.
  useEffect(() => {
    if (openId) trigger.current = openId;
  }, [openId]);

  return (
    <SentenceContext.Provider value={{ coarse, openId, open, close, messages: { ...defaultMessages, ...messages } }}>
      <p
        data-slot="editable-sentence"
        className={cn("text-sentence text-primary-foreground", toneClasses[tone], variant && variantClasses[variant], className)}
        {...props}
      >
        {children}
      </p>
    </SentenceContext.Provider>
  );
}

type EditableSentenceChoiceProps = Omit<ComponentProps<"select">, "value" | "defaultValue" | "onChange"> & {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** `<option>` elements. A native select, so phones get their own picker. */
  children: ReactNode;
  /** `marker` (default) underlines the choice in the outlook colour; `pill` draws the assumptions row's gray chip. */
  variant?: "marker" | "pill";
};

/** A value picked from a short list, e.g. "month". Uses a native select so phones get their own picker. */
function EditableSentenceChoice({ label, value, onValueChange, variant = "marker", className = "", children, ...props }: EditableSentenceChoiceProps) {
  useSentence("EditableSentenceChoice");
  if (variant === "pill") {
    return (
      <span data-slot="sentence-token" className="relative inline-flex max-w-full items-center align-middle whitespace-nowrap">
        <select
          {...props}
          aria-label={label}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(pillBox(), "max-w-full cursor-pointer appearance-none pe-8 [field-sizing:content] pointer-coarse:text-[16px]", className)}
        >
          {children}
        </select>
        <svg aria-hidden="true" viewBox="0 0 10 6" className="pointer-events-none absolute end-3 top-1/2 w-3 -translate-y-1/2">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span data-slot="sentence-token" className={cn("relative isolate inline-flex items-baseline whitespace-nowrap rounded-sm px-[0.08em] leading-none", "after:pointer-events-none after:absolute after:inset-x-[0.08em] after:bottom-0 after:-z-10 after:h-[0.2em] after:bg-(--sentence-tone)")}>
      <select
        {...props}
        aria-label={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        // A select can't take a ::before, so its own box grows: padding plus a cancelling negative margin keeps the
        // layout and makes the whole box tappable. Touch gets 16px text: iOS zooms the page on focus of anything smaller.
        className={cn(
          "cursor-pointer appearance-none bg-transparent ps-2.5 -ms-2.5 py-[2.5px] -my-[2.5px] pointer-coarse:py-3.5 pointer-coarse:-my-3.5 pe-[0.55em] text-current outline-none [field-sizing:content] pointer-coarse:text-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus",
          className,
        )}
      >
        {children}
      </select>
      <svg aria-hidden="true" viewBox="0 0 10 6" className="pointer-events-none absolute end-[0.08em] top-1/2 w-[0.32em] -translate-y-1/4">
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

type EditableSentenceValueProps = Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "prefix" | "type"> & {
  /** Accessible name, and the title of the stepper card. */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  /** Display format while not editing, e.g. digit grouping for the page's locale. */
  format?: (raw: string) => string;
  /** Message shown under the value; also marks it invalid. */
  error?: string;
  /** `marker` (default) underlines the value in the outlook colour; `pill` draws a gray chip, as the assumptions row does in Paper. */
  variant?: "marker" | "pill";
};

/**
 * One editable value. Its id is the anchor for the stepper card. Opening it shows the card; the card's Stepper
 * writes straight back through `onValueChange`, so the sentence and the card never disagree.
 */
function EditableSentenceValue({
  label,
  value,
  onValueChange,
  min,
  max,
  step = 1,
  prefix = "",
  suffix = "",
  format = (raw) => raw,
  error,
  variant = "marker",
  id: idProp,
  className = "",
  ...buttonProps
}: EditableSentenceValueProps) {
  const { coarse, openId, open, close, messages } = useSentence("EditableSentenceValue");
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;
  const shown = `${prefix}${format(value)}${suffix}`;
  const isOpen = openId === id;

  // Next moves to the following value in the document, even when it sits in another sentence.
  const next = () => {
    const values = editableValues(id);
    const following = values[values.indexOf(document.getElementById(id) as HTMLButtonElement) + 1];
    close();
    following?.click();
  };
  // Decided on activation, so the server render never touches `document`.
  const [hasNext, setHasNext] = useState(false);
  const activate = () => {
    const values = editableValues(id);
    setHasNext(values[values.length - 1]?.id !== id);
    open(id);
  };

  const errorText = error ? (
    <span id={errorId} role="alert" className="absolute start-0 top-full mt-1 whitespace-nowrap text-caption text-danger-foreground">
      {error}
    </span>
  ) : null;

  return (
    <span data-slot="sentence-token" className="relative inline-block whitespace-nowrap">
      <button
        {...buttonProps}
        type="button"
        id={id}
        data-editable-value=""
        data-invalid={error ? "" : undefined}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`${label}: ${shown}`}
        aria-describedby={error ? errorId : undefined}
        onClick={activate}
        className={cn(
          "tabular-nums",
          variant === "pill" ? cn(pillBox(error), isOpen && "bg-component-active") : cn(tokenBox, tokenMarker(error), focusSelf, isOpen && "bg-transparent-active"),
          className,
        )}
      >
        {shown}
      </button>
      {errorText}
      {isOpen ? (
        <StepperCard anchorId={id} label={label} coarse={coarse} doneLabel={messages.done} nextLabel={messages.next} onClose={close} onNext={hasNext ? next : undefined}>
          <Stepper
            size="lg"
            value={value}
            onValueChange={onValueChange}
            min={min}
            max={max}
            step={step}
            prefix={prefix}
            suffix={suffix}
            aria-label={label}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            decrementLabel={fill(messages.decrease, label)}
            incrementLabel={fill(messages.increase, label)}
          />
          {error ? <p className="mt-2 text-center text-caption text-danger-foreground">{error}</p> : null}
        </StepperCard>
      ) : null}
    </span>
  );
}

const CARD_WIDTH = 352;
const EDGE = 8;

/**
 * Places the card under its anchor, clamped to the viewport and flipped above when it would run off the bottom.
 * Writes the position straight to the element: the card is focusable as soon as it mounts, not after a re-render.
 */
function useAnchoredPosition(anchorId: string, enabled: boolean, cardRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const place = () => {
      const anchor = document.getElementById(anchorId);
      const card = cardRef.current;
      if (!anchor || !card) return;
      const rect = anchor.getBoundingClientRect();
      // Narrower than CARD_WIDTH on small windows, so both edges stay on screen.
      const width = Math.min(CARD_WIDTH, window.innerWidth - 2 * EDGE);
      const height = card.offsetHeight;
      const left = Math.min(Math.max(EDGE, rect.left), window.innerWidth - width - EDGE);
      const below = rect.bottom + EDGE;
      const top = below + height > window.innerHeight - EDGE ? Math.max(EDGE, rect.top - EDGE - height) : below;
      card.style.top = `${top}px`;
      card.style.left = `${left}px`;
      card.style.width = `${width}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { capture: true, passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }, [anchorId, enabled, cardRef]);
}

/**
 * Floating card for one value. Pointer: anchored beside the value. Touch: a bottom sheet over a scrim.
 * Moves focus in on open (not the input, which would pop the keyboard). Escape, Done or a tap outside closes it.
 */
function StepperCard({
  anchorId,
  label,
  coarse,
  doneLabel,
  nextLabel,
  onClose,
  onNext,
  children,
}: {
  anchorId: string;
  label: string;
  coarse: boolean;
  doneLabel: string;
  nextLabel: string;
  onClose: () => void;
  onNext?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useAnchoredPosition(anchorId, !coarse, ref);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      // Tab cycles inside the card: focus must not fall out to the browser chrome or the page behind it.
      if (event.key === "Tab" && ref.current) {
        const items = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])"));
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        const active = document.activeElement;
        const inside = ref.current.contains(active);
        if (event.shiftKey && (!inside || active === first || active === ref.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (!inside || active === last)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!ref.current?.contains(target) && !target.closest?.("[aria-haspopup=dialog]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [onClose]);

  const primary = coarse && onNext ? { label: nextLabel, action: onNext } : { label: doneLabel, action: onClose };
  const placement = coarse
    ? "fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-(--z-sheet) mx-auto max-w-[26rem]"
    : "fixed z-(--z-popover)";

  // Portalled: the sentence is a <p>, which can't contain the card's <div> and <h2>.
  return createPortal(
    <>
      {coarse ? <div aria-hidden="true" className="fixed inset-0 z-(--z-scrim) bg-transparent-active" /> : null}
      <div
        ref={ref}
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-slot="stepper-card"
        className={cn("stepper-card-enter rounded-card bg-container p-5 text-start text-body font-normal tracking-normal text-primary-foreground shadow-floating outline-none", placement)}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-body-sm font-semibold">{label}</h2>
          <button
            type="button"
            onClick={primary.action}
            className="h-11 rounded-full bg-brand-solid px-4 text-body-sm font-semibold text-on-brand-solid-foreground touch-manipulation transition-colors duration-150 ease-out hover:bg-brand-solid-hover active:bg-brand-solid-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus"
          >
            {primary.label}
          </button>
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}

export { EditableSentence, EditableSentenceChoice, EditableSentenceValue };
export type { EditableSentenceChoiceProps, EditableSentenceProps, EditableSentenceValueProps };
