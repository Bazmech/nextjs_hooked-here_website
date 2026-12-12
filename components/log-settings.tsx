"use client";

import { useActionState } from "react";
import { updateLog } from "@/app/log/actions";
import { initialActionState } from "@/lib/types";

export function LogSettings({
  id,
  name,
  visibility,
}: {
  id: string;
  name: string;
  visibility: "private" | "public";
}) {
  const [state, action, pending] = useActionState(updateLog, initialActionState);

  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="logId" value={id} />
      <label className="field">
        <span>Name</span>
        <input name="name" required maxLength={80} defaultValue={name} />
      </label>
      <fieldset className="field" style={{ border: 0, margin: 0, padding: 0 }}>
        <legend>Who can see it</legend>
        <div className="check-row">
          <label>
            <input type="radio" name="visibility" value="private" defaultChecked={visibility === "private"} />
            Private
          </label>
          <label>
            <input type="radio" name="visibility" value="public" defaultChecked={visibility === "public"} />
            Public on the catch log
          </label>
        </div>
      </fieldset>
      <p className="muted">
        Private logs stay off the catch log. A share link still opens them. Public logs are
        listed for anyone to read.
      </p>
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save log"}
      </button>
      {!state.ok && state.error ? <p className="error-text" role="alert">{state.error}</p> : null}
      {state.ok ? <p className="gps-note">Saved.</p> : null}
    </form>
  );
}
