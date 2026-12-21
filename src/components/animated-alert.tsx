"use client";

import type { ComponentProps } from "react";
import { Alert } from "@/components/primitives/alert";
import { usePresence } from "@/hooks/use-presence";

type AnimatedAlertProps = Pick<ComponentProps<typeof Alert>, "children" | "className" | "size" | "variant"> & {
  visible: boolean;
};

export function AnimatedAlert({ visible, ...props }: AnimatedAlertProps) {
  const { rendered, present } = usePresence(visible);

  // Mount as soon as the alert is visible. `rendered` waits for an animation frame, and the alert must exist
  // (and be announced as role=alert) even while frames are paused; `present` still drives the enter transition.
  if (!rendered && !visible) return null;

  return (
    <Alert
      animated
      aria-hidden={visible ? undefined : true}
      data-visible={present}
      {...props}
    />
  );
}
