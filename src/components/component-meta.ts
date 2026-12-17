/**
 * Usage rules for a reusable component, read by scripts/ds-validate and by agents.
 * One `<name>.meta.ts` next to each component in the folders DESIGN.md lists.
 */
export type ComponentMeta = {
  /** The exported JSX name the rules apply to. */
  component: string;
  /** Other exports that belong to it (compound parts). Rules on `component` cover them too. */
  parts?: readonly string[];
  /** Every entry has all three: the situation, why the component is wrong there, and what to use. */
  whenNotToUse: readonly { when: string; why: string; instead: string }[];
  /** Numbers only: the validator checks these. A new kind of limit needs a validator change. */
  limits?: {
    /** Longest literal string child, in characters. */
    maxLabelChars?: number;
    /**
     * At most `max` uses per file with `prop` equal to `value`.
     * `includeWhenOmitted`: a call without the prop counts too (the prop's default is `value`).
     */
    maxPerView?: { prop: string; value: string; max: number; includeWhenOmitted?: boolean };
  };
  /** Words people use for it, so a search for "CTA" finds Button. */
  aliases?: readonly string[];
  /** Raw HTML elements this component replaces at call sites. */
  replaces?: readonly string[];
  /** The canonical call. */
  example: string;
  /** Set only for components the validator checks directly (Part 3). */
  allowedClasses?: readonly string[];
  allowedStyles?: readonly string[];
};
