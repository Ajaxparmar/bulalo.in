"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from "react";
import { useFormStatus } from "react-dom";

function SubmitStatus({ form }: { form: RefObject<HTMLFormElement | null> }) {
  const { pending } = useFormStatus();

  useLayoutEffect(() => {
    if (!pending || !form.current) return;

    // form.elements includes Save buttons outside the form linked by form="…".
    const buttons = Array.from(form.current.elements).filter(
      (control): control is HTMLButtonElement =>
        control instanceof HTMLButtonElement && control.type === "submit" && !control.disabled,
    );
    for (const button of buttons) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    }
    return () => {
      for (const button of buttons) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
      }
    };
  }, [form, pending]);

  return null;
}

export default function ActionForm({ children, ...props }: ComponentPropsWithoutRef<"form">) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} {...props}>
      <SubmitStatus form={form} />
      {children}
    </form>
  );
}
