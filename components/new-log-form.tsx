"use client";

import { useActionState } from "react";
import { createLog } from "@/app/log/actions";
import { initialActionState } from "@/lib/types";

export function NewLogForm() {
  const [state, action, pending] = useActionState(createLog, initialActionState);
  return (
    <form action={action} className="form-grid">
      <label className="field">
        <span>Name</span>
        <input name="name" required maxLength={80} placeholder="Dawn session, lake 3" />
      </label>
      <button className="btn btn-brass" type="submit" disabled={pending}>
        {pending ? "Opening…" : "Open log"}
      </button>
      {!state.ok && state.error ? <p className="error-text" role="alert">{state.error}</p> : null}
    </form>
  );
}
