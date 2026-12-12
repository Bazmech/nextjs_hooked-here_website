"use client";

import { useActionState } from "react";
import { updateLog } from "@/app/log/actions";
import { initialActionState } from "@/lib/types";

export function LogSettings({
  id,
  name,
  placeName,
  websiteUrl,
  visibility,
}: {
  id: string;
  name: string;
  placeName: string | null;
  websiteUrl: string | null;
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
      <label className="field">
        <span>Fishery or place</span>
        <input
          name="placeName"
          maxLength={120}
          defaultValue={placeName ?? ""}
          placeholder="Magpie Lake"
          autoComplete="off"
        />
      </label>
      <label className="field">
        <span>Website</span>
        <input
          name="websiteUrl"
          type="text"
          inputMode="url"
          spellCheck={false}
          maxLength={500}
          defaultValue={websiteUrl ?? ""}
          placeholder="https://example.com"
          autoComplete="url"
        />
      </label>
      <p className="muted">
        Optional. Shown when someone views the log, so they can find the water or who manages it.
      </p>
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
