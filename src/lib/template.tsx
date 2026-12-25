import { Fragment, type ReactNode } from "react";

/** Split "Start with {principal}, …" into text and React nodes, so each placeholder can be a control. */
export function renderTemplate(template: string, parts: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{[A-Za-z]+\})/).map((piece, index) => {
    const match = /^\{([A-Za-z]+)\}$/.exec(piece);
    if (!match) return <Fragment key={index}>{piece}</Fragment>;
    return <Fragment key={index}>{parts[match[1]!]}</Fragment>;
  });
}

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{([A-Za-z]+)\}/g, (_, key: string) => String(values[key] ?? ""));
