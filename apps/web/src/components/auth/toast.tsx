"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

const VISIBLE_MS = 4000;

/** Confirms a completed action with the design system's `.toast`. */
export function useToast(): { toast: ReactNode; show: (message: string) => void } {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);
  const show = useCallback((next: string) => setMessage(next), []);
  const toast = (
    <div className={`toast${message ? " is-open" : ""}`} role="status">
      {message}
    </div>
  );
  return { toast, show };
}
