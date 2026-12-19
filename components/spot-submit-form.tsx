"use client";

import { useActionState, useMemo, useState } from "react";
import { submitFishingSpot } from "@/app/spots/actions";
import { SPOT_NAME_MAX, SPOT_NOTE_MAX } from "@/lib/fishing-spot-submit";
import { initialActionState } from "@/lib/types";
import type { WorldCountry } from "@/lib/world-countries";

export type SpotSubmitKind = {
  kind: string;
  label: string;
};

export function SpotSubmitForm({
  countries,
  kindsByCountry,
  defaultKinds,
  defaultCountry,
}: {
  countries: readonly WorldCountry[];
  kindsByCountry: Readonly<Record<string, readonly SpotSubmitKind[]>>;
  defaultKinds: readonly SpotSubmitKind[];
  defaultCountry?: string;
}) {
  const [state, action, pending] = useActionState(submitFishingSpot, initialActionState);
  const [country, setCountry] = useState(defaultCountry ?? "");
  const [handledNonce, setHandledNonce] = useState<number | null>(null);
  const kinds = useMemo(
    () => (country && kindsByCountry[country] ? kindsByCountry[country] : defaultKinds),
    [country, defaultKinds, kindsByCountry],
  );

  if (state.ok && state.nonce !== handledNonce) {
    setHandledNonce(state.nonce);
    setCountry(defaultCountry ?? "");
  }

  return (
    <form key={state.ok ? state.nonce : "new"} action={action} className="form-grid">
      <label className="hp-field" aria-hidden="true">
        <span>Company</span>
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="field">
        <span>Country</span>
        <select
          name="country"
          required
          value={country}
          onChange={(event) => setCountry(event.target.value)}
        >
          <option value="">Choose a country</option>
          {countries.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Name</span>
        <input
          name="name"
          required
          maxLength={SPOT_NAME_MAX}
          placeholder={country === "UK" ? "Sunrise lakes" : country === "FR" ? "Lac d'Annecy" : "Lake name"}
          autoComplete="off"
        />
      </label>
      <label className="field">
        <span>Pin type</span>
        <select name="kind" required defaultValue={kinds[0]?.kind} key={country || "none"}>
          {kinds.map((kind) => (
            <option key={kind.kind} value={kind.kind}>
              {kind.label}
            </option>
          ))}
        </select>
      </label>
      <div className="coord-grid">
        <label className="field">
          <span>Latitude</span>
          <input
            name="latitude"
            required
            inputMode="decimal"
            placeholder={country === "UK" ? "53.942841" : country === "FR" ? "45.84936" : "53.3"}
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span>Longitude</span>
          <input
            name="longitude"
            required
            inputMode="decimal"
            placeholder={country === "UK" ? "-1.494298" : country === "FR" ? "6.17131" : "-6.2"}
            autoComplete="off"
          />
        </label>
      </div>
      <label className="field">
        <span>Note</span>
        <input
          name="note"
          maxLength={SPOT_NOTE_MAX}
          placeholder={
            country === "UK"
              ? "Postcode or a short note"
              : country === "FR"
                ? "Town, department, or a short note"
                : "Town or a short note"
          }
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
          placeholder="https://example.com"
          autoComplete="url"
        />
      </label>
      <button className="btn btn-brass" type="submit" disabled={pending}>
        {pending ? "Submitting…" : "Submit this place"}
      </button>
      {!state.ok && state.error ? (
        <p className="error-text" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="gps-note">Submitted for review.</p> : null}
    </form>
  );
}
