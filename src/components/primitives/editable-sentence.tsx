"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { Stepper, stepDecimal } from "@/components/primitives/stepper";
import { useControllableState } from "@/hooks/use-controllable-state";

type Tone = "low" | "expected" | "high";

type Messages = {
  done: string;
  decrease: (label: string) => string;
  increase: (label: string) => string;
};

const defaultMessages: Messages = {
  done: "Done",
  decrease: (label) => `Decrease ${label.toLowerCase()}`,
  increase: (label) => `Increase ${label.toLowerCase()}`,
};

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
  open: (id: string, trigger: HTMLButtonElement) => void;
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
  "relative isolate inline-flex items-baseline whitespace-nowrap rounded-sm px-[0.08em] leading-none " +
  "transition-[background-color,color] duration-150 ease-out touch-manipulation hover:bg-transparent-hover " +
  "after:pointer-events-none after:absolute after:inset-x-[0.08em] after:bottom-0 after:-z-10 " +
  "after:transition-[background-color] after:duration-(--duration-recolor) after:ease-out";
const focusWithin =
  "has-focus-visible:bg-transparent-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-border-focus";
const focusSelf = "focus-visible:bg-transparent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus";

type EditableSentenceProps = ComponentProps<"p"> & {
  /** Colours the marker under each editable value; match it to the selected outlook. */
  tone?: Tone;
  messages?: Partial<Messages>;
};

/**
 * A sentence whose values are the inputs: "Start with €40,000, add €1,000 every month…".
 * Fine pointer: values are inline inputs. Coarse pointer: tapping a value opens a stepper card.
 */
function EditableSentence({ tone = "expected", messages, className = "", children, ...props }: EditableSentenceProps) {
  const coarse = useCoarsePointer();
  const [openId, setOpenId] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = useCallback((id: string, element: HTMLButtonElement) => {
    trigger.current = element;
    setOpenId((current) => (current === id ? null : id));
  }, []);
  const close = useCallback(() => {
    setOpenId(null);
    trigger.current?.focus();
  }, []);

  return (
    <SentenceContext.Provider value={{ coarse, openId, open, close, messages: { ...defaultMessages, ...messages } }}>
      <p
        data-slot="editable-sentence"
        className={`text-sentence text-primary-foreground ${toneClasses[tone]} ${className}`}
        {...props}
      >
        {children}
      </p>
    </SentenceContext.Provider>
  );
}

type EditableSentenceValueProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step" | "prefix"> & {
  /** Accessible name, and the title of the stepper card on touch. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  /** Display format while not editing, e.g. digit grouping for the page's locale. */
  format?: (raw: string) => string;
  /** Message shown under the value; also marks it invalid. */
  error?: string;
};

function EditableSentenceValue({
  label,
  value,
  defaultValue = "",
  onValueChange,
  min,
  max,
  step = 1,
  prefix = "",
  suffix = "",
  format = (raw) => raw,
  error,
  id: idProp,
  className = "",
  onFocus,
  onBlur,
  onKeyDown,
  ...inputProps
}: EditableSentenceValueProps) {
  const { coarse, openId, open, close, messages } = useSentence("EditableSentenceValue");
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [editing, setEditing] = useState(false);
  const shown = `${prefix}${format(current)}${suffix}`;
  const isOpen = openId === id;

  const errorText = error ? (
    <span id={errorId} role="alert" className="absolute start-0 top-full mt-1 whitespace-nowrap text-caption text-danger-foreground">
      {error}
    </span>
  ) : null;

  if (coarse) {
    return (
      <span data-slot="sentence-token" className="relative inline-block whitespace-nowrap">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={`${label}: ${shown}`}
          aria-describedby={error ? errorId : undefined}
          onClick={(event) => open(id, event.currentTarget)}
          className={`tabular-nums ${tokenBox} ${tokenMarker(error)} ${focusSelf} ${isOpen ? "bg-transparent-active" : ""} ${className}`}
        >
          {shown}
        </button>
        {errorText}
        {isOpen ? (
          <StepperCard label={label} onClose={close} doneLabel={messages.done}>
            <Stepper
              id={id}
              size="lg"
              value={current}
              onValueChange={setCurrent}
              min={min}
              max={max}
              step={step}
              prefix={prefix}
              suffix={suffix}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              decrementLabel={messages.decrease(label)}
              incrementLabel={messages.increase(label)}
            />
            {error ? <p className="mt-2 text-center text-caption text-danger-foreground">{error}</p> : null}
          </StepperCard>
        ) : null}
      </span>
    );
  }

  return (
    // A label, so the whole value (€, digits, %) is one underlined target and clicking the € focuses the input.
    <label
      htmlFor={id}
      data-slot="sentence-token"
      className={`cursor-text ${tokenBox} ${tokenMarker(error)} ${focusWithin}`}
    >
      {prefix}
      <input
        {...inputProps}
        id={id}
        aria-label={label}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={editing ? current : format(current)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onFocus={(event) => {
          setEditing(true);
          const input = event.currentTarget;
          requestAnimationFrame(() => input.select());
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setEditing(false);
          onBlur?.(event);
        }}
        onChange={(event) => setCurrent(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            setCurrent(stepDecimal(current, event.key === "ArrowUp" ? 1 : -1, { min, max, step }));
          } else if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        className={`min-w-[1ch] bg-transparent text-center tabular-nums text-current outline-none [field-sizing:content] ${className}`}
      />
      {suffix}
      {errorText}
    </label>
  );
}

type EditableSentenceChoiceProps = Omit<ComponentProps<"select">, "value" | "defaultValue" | "onChange"> & {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** `<option>` elements. A native select, so phones get their own picker. */
  children: ReactNode;
};

function EditableSentenceChoice({ label, value, defaultValue = "", onValueChange, className = "", children, ...props }: EditableSentenceChoiceProps) {
  useSentence("EditableSentenceChoice");
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange });
  return (
    <span data-slot="sentence-token" className={`${tokenBox} ${tokenMarker()} ${focusWithin}`}>
      <select
        {...props}
        aria-label={label}
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
        className={`cursor-pointer appearance-none bg-transparent pe-[0.55em] text-current outline-none [field-sizing:content] ${className}`}
      >
        {children}
      </select>
      <svg aria-hidden="true" viewBox="0 0 10 6" className="pointer-events-none absolute end-[0.08em] top-1/2 w-[0.32em] -translate-y-1/4">
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** Floating card near the thumb. Moves focus in on open; Escape, Done or a tap outside closes it. */
function StepperCard({ label, doneLabel, onClose, children }: { label: string; doneLabel: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    // Focus the card, not the input: focusing the input would pop the keyboard open.
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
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

  // Portalled: the sentence is a <p>, which can't contain the card's <div> and <h2>.
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-slot="stepper-card"
      className="stepper-card-enter fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-[26rem] whitespace-normal rounded-card bg-container p-5 text-start text-body font-normal tracking-normal text-primary-foreground shadow-floating outline-none"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-body-sm font-semibold">{label}</h2>
        <button
          type="button"
          onClick={onClose}
          className="h-11 rounded-full bg-brand-solid px-4 text-body-sm font-semibold text-on-brand-solid-foreground touch-manipulation hover:bg-brand-solid-hover active:bg-brand-solid-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus"
        >
          {doneLabel}
        </button>
      </div>
      {children}
    </div>,
    document.body,
  );
}

export { EditableSentence, EditableSentenceChoice, EditableSentenceValue };
export type { EditableSentenceChoiceProps, EditableSentenceProps, EditableSentenceValueProps };
