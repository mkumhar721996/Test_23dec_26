"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, type NewStaffUser } from "@/lib/sellers/api-client";

type Props = {
  onClose: () => void;
  onAdd: (user: NewStaffUser) => Promise<void>;
};

export function AddStaffModal({ onClose, onAdd }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<NewStaffUser["role"]>("staff");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Return focus to whatever opened the dialog once it closes, however it closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    nameRef.current?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        "input, select, button:not([disabled])",
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    setBusy(true);
    setErrors({});
    try {
      await onAdd({ name, email, role });
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) setErrors(error.errors);
      else setErrors({ form: "The staff user could not be added. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="backdrop is-open" onClick={onClose} />
      <div ref={dialogRef} className="modal is-open" role="dialog" aria-modal="true" aria-labelledby="add-staff-title">
        <form
          className="stack p-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <h2 id="add-staff-title">Add staff user</h2>
          {errors.form ? (
            <div className="alert alert-danger" role="alert">
              {errors.form}
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="staff-name">Full name</label>
            <input
              ref={nameRef}
              className={errors.name ? "input is-invalid" : "input"}
              id="staff-name"
              value={name}
              autoComplete="off"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "staff-name-error" : undefined}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name ? (
              <span className="field-error" id="staff-name-error">
                {errors.name}
              </span>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="staff-email">Email</label>
            <input
              className={errors.email ? "input is-invalid" : "input"}
              id="staff-email"
              type="email"
              value={email}
              autoComplete="off"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "staff-email-error" : undefined}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email ? (
              <span className="field-error" id="staff-email-error">
                {errors.email}
              </span>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="staff-role">Role</label>
            <select
              className="select"
              id="staff-role"
              value={role}
              aria-describedby="staff-role-hint"
              onChange={(e) => setRole(e.target.value as NewStaffUser["role"])}
            >
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
            </select>
            <span className="field-hint" id="staff-role-hint">
              Staff can view only. Managers can edit listings. Only owners add or remove staff users.
            </span>
          </div>
          <div className="cluster">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Add staff user
            </button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
