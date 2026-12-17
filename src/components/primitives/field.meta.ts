import type { ComponentMeta } from "@/components/component-meta";

export const fieldMeta = {
  component: "Field",
  parts: ["FieldSet", "FieldGroup", "FieldContent", "FieldLabel", "FieldDescription", "FieldError"],
  whenNotToUse: [
    {
      // portfolio-tracker.tsx builds the add-fund form from raw <label> grids.
      when: "Labelling a form control with a hand-built <label> and its own text classes",
      why: "Field wires the label, description and error to the control and keeps label type and spacing the same on every form.",
      instead: "<Field><FieldLabel htmlFor={id}>…</FieldLabel><Input id={id} /></Field>",
    },
    {
      when: "A number input with a unit (€, %, years)",
      why: "NumericField already composes Field, DecimalInput, the unit and digit grouping.",
      instead: "<NumericField>",
    },
  ],
  aliases: ["form field", "form row", "label"],
  replaces: ["label"],
  example: '<Field invalid={!!error}><FieldLabel htmlFor={id}>{label}</FieldLabel><Input id={id} aria-describedby={`${id}-description`} /><FieldDescription id={`${id}-description`}>{description}</FieldDescription></Field>',
} satisfies ComponentMeta;
