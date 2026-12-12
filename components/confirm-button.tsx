"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

const DOUBLE_CLICK_MS = 600;

export function ConfirmButton({
  children,
  confirm,
  title,
  message,
  tone = "danger",
  triggerClassName,
}: {
  children: string;
  confirm: string;
  title: string;
  message: string;
  tone?: "danger" | "quiet";
  triggerClassName?: string;
}) {
  const { pending } = useFormStatus();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<{ x: number; y: number; until: number } | null>(null);
  const submitted = useRef(false);
  const wasPending = useRef(false);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const messageId = useId();
  const buttonClass = `btn btn-small ${tone === "danger" ? "btn-danger" : "btn-quiet"}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open, pending]);

  useEffect(() => {
    if (!open) submitted.current = false;
    if (wasPending.current && !pending) setOpen(false);
    wasPending.current = pending;
  }, [open, pending]);

  function close() {
    if (pending) return;
    setOpen(false);
  }

  function openDialog(event: React.MouseEvent<HTMLButtonElement>) {
    if (event.detail > 0) {
      opener.current = {
        x: event.clientX,
        y: event.clientY,
        until: performance.now() + DOUBLE_CLICK_MS,
      };
    } else {
      opener.current = null;
    }
    setOpen(true);
  }

  function confirmDelete(event: React.MouseEvent<HTMLButtonElement>) {
    const start = opener.current;
    const sameSpot =
      start != null &&
      event.detail > 0 &&
      Math.abs(event.clientX - start.x) < 16 &&
      Math.abs(event.clientY - start.y) < 16 &&
      performance.now() < start.until;
    if (sameSpot || submitted.current) {
      event.preventDefault();
      return;
    }
    submitted.current = true;
  }

  return (
    <>
      <button
        type="button"
        className={triggerClassName ?? buttonClass}
        role={triggerClassName ? "menuitem" : undefined}
        onClick={openDialog}
        disabled={pending}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onClose={() => setOpen(false)}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const start = opener.current;
          const fromOpeningClick =
            start != null &&
            Math.abs(event.clientX - start.x) < 16 &&
            Math.abs(event.clientY - start.y) < 16 &&
            performance.now() < start.until;
          if (!fromOpeningClick) close();
        }}
      >
        <h2 id={titleId}>{title}</h2>
        <p id={messageId}>{message}</p>
        <div className="row-actions confirm-actions">
          <button type="button" className="btn btn-quiet btn-small" onClick={close} disabled={pending}>
            Cancel
          </button>
          {open ? (
            <button type="submit" className={buttonClass} disabled={pending} onClick={confirmDelete}>
              {pending ? "Working…" : confirm}
            </button>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
