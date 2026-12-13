"use client";

import { useFormStatus } from "react-dom";
import { setLogImage } from "@/app/log/actions";

function SubmitLabel({ isLogImage }: { isLogImage: boolean }) {
  const { pending } = useFormStatus();
  let label = "Set as log image";
  if (pending) label = "Saving…";
  else if (isLogImage) label = "Clear log image";
  return (
    <button className="btn btn-quiet btn-small" type="submit" disabled={pending}>
      {label}
    </button>
  );
}

export function LogImageButton({
  logId,
  catchId,
  isLogImage,
}: {
  logId: string;
  catchId: string;
  isLogImage: boolean;
}) {
  return (
    <form action={setLogImage}>
      <input type="hidden" name="logId" value={logId} />
      <input type="hidden" name="catchId" value={isLogImage ? "" : catchId} />
      <SubmitLabel isLogImage={isLogImage} />
    </form>
  );
}
