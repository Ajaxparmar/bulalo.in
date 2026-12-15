"use client";

import { useEffect } from "react";

export default function ButtonSpinner() {
  useEffect(() => {
    const timers = new Map<HTMLElement, number>();

    function clear(control: HTMLElement) {
      window.clearTimeout(timers.get(control));
      timers.delete(control);
      delete control.dataset.buttonLoading;
    }

    function indicate(control: HTMLElement, duration: number) {
      clear(control);
      control.dataset.buttonLoading = "true";
      timers.set(control, window.setTimeout(() => clear(control), duration));
    }

    function handleClick(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const control = event.target.closest<HTMLElement>('button[type="button"], a[class*="button"], .admin-view-site, .desktop-listing-link');
      if (control && !control.matches(":disabled")) indicate(control, 400);
    }

    // Native logout posts navigate away without React form status.
    function handleSubmit(event: SubmitEvent) {
      if (!event.defaultPrevented && event.submitter instanceof HTMLButtonElement) {
        indicate(event.submitter, 15000);
      }
    }

    function reset() {
      timers.forEach((_, control) => clear(control));
    }

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit);
    window.addEventListener("pageshow", reset);
    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit);
      window.removeEventListener("pageshow", reset);
      reset();
    };
  }, []);

  return null;
}
