"use client";

import Image from "next/image";
import { useEffect, useId, useRef } from "react";
import type { CatchView } from "@/lib/types";

export function PhotoDialog({
  item,
  onClose,
}: {
  item: CatchView | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const title = item?.title?.trim() || "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);

  function requestClose() {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-dialog"
      aria-labelledby={item && title ? titleId : undefined}
      aria-label={item && !title ? "Photograph" : undefined}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      {item ? (
        <div className="photo-dialog-sheet">
          <div className="photo-dialog-bar">
            {title ? <h2 id={titleId}>{title}</h2> : null}
            <button type="button" className="btn btn-quiet btn-small" onClick={requestClose}>
              Close
            </button>
          </div>
          <div className="photo-dialog-frame">
            <Image
              src={item.imageUrl}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 900px) 64rem, calc(100vw - 2rem)"
            />
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
