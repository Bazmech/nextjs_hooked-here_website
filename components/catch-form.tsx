"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import exifr from "exifr";
import { useActionState, useEffect, useState } from "react";
import { addCatch, updateCatch } from "@/app/log/actions";
import { MAX_UPLOAD_BYTES } from "@/lib/limits";
import { initialActionState, type ActionState } from "@/lib/types";

const SwimMap = dynamic(() => import("@/components/swim-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

type Coord = { latitude: number; longitude: number };
type PinMode = "auto" | "on" | "off";

export function CatchForm(props: {
  logId: string;
  catchId?: string;
  currentImageUrl?: string;
  initialTitle?: string;
  initialDescription?: string;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
}) {
  const isEdit = Boolean(props.catchId);
  const router = useRouter();
  const action = isEdit
    ? updateCatch.bind(null, props.logId, props.catchId ?? "")
    : addCatch.bind(null, props.logId);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    initialActionState,
  );
  const [dismissedNonce, setDismissedNonce] = useState<number | null>(null);
  const successNonce = state.ok ? state.nonce : null;

  useEffect(() => {
    if (successNonce == null) return;
    router.refresh();
  }, [successNonce, router]);

  return (
    <CatchFields
      // Remount after each successful add so the file input clears. Keep the
      // same key while state.ok stays true so a second photo can be chosen.
      key={isEdit ? "edit" : successNonce != null ? `ok-${successNonce}` : "idle"}
      {...props}
      formAction={formAction}
      pending={pending}
      error={state.ok ? "" : state.error}
      saved={state.ok && dismissedNonce !== state.nonce}
      onPickFile={() => {
        if (state.ok) setDismissedNonce(state.nonce);
      }}
    />
  );
}

function CatchFields({
  catchId,
  currentImageUrl,
  initialTitle = "",
  initialDescription = "",
  initialLatitude = null,
  initialLongitude = null,
  formAction,
  pending,
  error,
  saved,
  onPickFile,
}: {
  logId: string;
  catchId?: string;
  currentImageUrl?: string;
  initialTitle?: string;
  initialDescription?: string;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  formAction: (formData: FormData) => void;
  pending: boolean;
  error: string;
  saved: boolean;
  onPickFile: () => void;
}) {
  const isEdit = Boolean(catchId);
  const [preview, setPreview] = useState<string | null>(null);
  const [coords, setCoords] = useState<Coord | null>(
    initialLatitude != null && initialLongitude != null
      ? { latitude: initialLatitude, longitude: initialLongitude }
      : null,
  );
  const [latDraft, setLatDraft] = useState(initialLatitude?.toString() ?? "");
  const [lngDraft, setLngDraft] = useState(initialLongitude?.toString() ?? "");
  const [pinMode, setPinMode] = useState<PinMode>(
    initialLatitude != null && initialLongitude != null ? "on" : isEdit ? "off" : "auto",
  );
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");

  function placePin(next: Coord | null, mode: PinMode) {
    setCoords(next);
    setLatDraft(next ? String(next.latitude) : "");
    setLngDraft(next ? String(next.longitude) : "");
    setPinMode(mode);
  }

  function updateCoord(which: "latitude" | "longitude", raw: string) {
    const nextLat = which === "latitude" ? raw : latDraft;
    const nextLng = which === "longitude" ? raw : lngDraft;
    if (which === "latitude") setLatDraft(raw);
    else setLngDraft(raw);
    if (nextLat.trim() === "" && nextLng.trim() === "") {
      setCoords(null);
      setPinMode("off");
      return;
    }
    const latitude = Number(nextLat);
    const longitude = Number(nextLng);
    if (
      Number.isFinite(latitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      Number.isFinite(longitude) &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      setCoords({ latitude, longitude });
      setPinMode("on");
    }
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function onFile(file: File | null) {
    onPickFile();
    setLocalError("");
    setNote("");
    if (preview) URL.revokeObjectURL(preview);
    if (!file) {
      setPreview(null);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setPreview(null);
      setLocalError("Photographs need to be 15 MB or smaller.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    try {
      const gps = await exifr.gps(file);
      if (gps && typeof gps.latitude === "number" && typeof gps.longitude === "number") {
        placePin({ latitude: gps.latitude, longitude: gps.longitude }, "on");
        setNote("Location read from the photograph. Move the pin if the swim is off.");
        return;
      }
    } catch {
      // The server reads the same metadata again, including formats the browser cannot.
    }
    if (coords) {
      setPinMode("on");
      setNote("No location in this photograph. The current pin stays until you move or remove it.");
      return;
    }
    setPinMode("auto");
    setNote("No location in this photograph. Drop a pin, or leave the map and we will check the file again.");
  }

  return (
    <form action={formAction} className="form-grid">
      {currentImageUrl ? (
        <span className="file-preview photo-frame">
          <Image src={currentImageUrl} alt="" fill unoptimized sizes="280px" />
        </span>
      ) : null}
      <label className="field">
        <span>{isEdit ? "Replace photograph" : "Photograph"}</span>
        <input
          className="file-input"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/avif"
          required={!isEdit}
          onChange={(event) => void onFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <p className="muted">
        Only the photograph is required. Files over 15 MB are refused. Larger pictures are
        resized so the long edge is 2048 pixels and saved as WebP.
      </p>
      {preview ? (
        // Local object URL from the file picker, before the photograph is stored.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="file-preview" src={preview} alt="" />
      ) : null}
      <label className="field">
        <span>Title</span>
        <input name="title" maxLength={120} defaultValue={initialTitle} placeholder="Optional" />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea
          name="description"
          maxLength={2000}
          defaultValue={initialDescription}
          placeholder="Optional"
        />
      </label>
      <div className="map-frame">
        <SwimMap
          mode="pick"
          value={coords}
          onChange={(next) => {
            placePin(next, "on");
            setNote("Pin moved.");
          }}
        />
      </div>
      <div className="coord-grid">
        <label className="field">
          <span>Latitude</span>
          <input
            name="latitude"
            inputMode="decimal"
            value={latDraft}
            onChange={(event) => updateCoord("latitude", event.target.value)}
          />
        </label>
        <label className="field">
          <span>Longitude</span>
          <input
            name="longitude"
            inputMode="decimal"
            value={lngDraft}
            onChange={(event) => updateCoord("longitude", event.target.value)}
          />
        </label>
      </div>
      <input type="hidden" name="pin" value={pinMode} />
      <div className="row-actions">
        <button
          type="button"
          className="btn btn-quiet btn-small"
          onClick={() => {
            placePin(null, "off");
            setNote("Pin removed.");
          }}
        >
          Remove pin
        </button>
        <button className="btn btn-brass" type="submit" disabled={pending || Boolean(localError)}>
          {pending ? "Saving…" : isEdit ? "Save photograph" : "Add photograph"}
        </button>
      </div>
      {note ? <p className="gps-note">{note}</p> : null}
      {localError ? <p className="error-text" role="alert">{localError}</p> : null}
      {error ? <p className="error-text" role="alert">{error}</p> : null}
      {saved ? <p className="gps-note">{isEdit ? "Saved." : "Added to the log."}</p> : null}
    </form>
  );
}
