"use client";

import { useEffect, useRef } from "react";
import styles from "./LoginWelcome.module.css";

export default function LoginWelcome({ name, destination }: {
  name: string | null;
  destination: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const url = new URL(window.location.href);
    url.searchParams.delete("welcome");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);

    dialog.showModal();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => dialog.close(), reducedMotion ? 1200 : 2600);
    return () => {
      window.clearTimeout(timer);
      dialog.close();
    };
  }, []);

  return (
    <dialog className={styles.screen} ref={ref} aria-labelledby="welcome-title">
      <button className={styles.skip} onClick={() => ref.current?.close()} type="button">
        Skip <span aria-hidden="true">→</span>
      </button>
      <div className={styles.brand}>
        <svg viewBox="0 0 64 76" width="64" height="76" aria-hidden="true">
          <path fill="currentColor" d="M32 1a30 30 0 0 0-30 30c0 18 22 37 28 43a3 3 0 0 0 4 0c6-6 28-25 28-43A30 30 0 0 0 32 1Z" />
          <path d="m19 31 9 9 17-18" fill="none" stroke="#191712" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div>Bulalo<span>.in</span></div>
      </div>
      <div className={styles.greeting}>
        <div id="welcome-title">Welcome{name?.trim() ? `, ${name.trim()}` : ""}</div>
        <div className={styles.destination}>{destination}</div>
      </div>
    </dialog>
  );
}
