"use client";

import type { ComponentProps } from "react";
import { Alert } from "@/components/primitives/alert";
import { usePresence } from "@/hooks/use-presence";

type AnimatedAlertProps = Pick<ComponentProps<typeof Alert>, "children" | "className" | "size" | "variant"> & {
  visible: boolean;
};

export function AnimatedAlert({ visible, ...props }: AnimatedAlertProps) {
  const { rendered, present } = usePresence(visible);

  if (!rendered) return null;

  return (
    <Alert
      animated
      aria-hidden={visible ? undefined : true}
      data-visible={present}
      {...props}
    />
  );
}
