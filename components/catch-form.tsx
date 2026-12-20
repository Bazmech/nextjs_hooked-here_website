"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import exifr from "exifr";
import { useActionState, useEffect, useRef, useState } from "react";
import { addCatch, updateCatch } from "@/app/log/actions";
import { fillCaption, type CaptionResult } from "@/lib/caption";
import { usableLatLng } from "@/lib/coords";
import { MAX_DIRECT_UPLOAD_BYTES, MAX_UPLOAD_BYTES } from "@/lib/limits";
import { assignInputFile, shrinkPhotograph } from "@/lib/shrink-photograph";
import { initialActionState, type ActionState } from "@/lib/types";

const SwimMap = dynamic(() => import("@/components/swim-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

const CAPTION_STEPS = [
  "Analysing the photograph…",
  "Checking the fish and the bank…",
  "Receiving the suggestion…",
];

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
  captionEnabled?: boolean;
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
  captionEnabled = false,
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
  captionEnabled?: boolean;
  formAction: (formData: FormData) => void;
  pending: boolean;
  error: string;
  saved: boolean;
  onPickFile: () => void;
}) {
  const isEdit = Boolean(catchId);
  const [preview, setPreview] = useState<string | null>(null);
  const initialPin = usableLatLng(initialLatitude, initialLongitude);
  const [coords, setCoords] = useState<Coord | null>(initialPin);
  const [latDraft, setLatDraft] = useState(initialPin ? String(initialPin.latitude) : "");
  const [lngDraft, setLngDraft] = useState(initialPin ? String(initialPin.longitude) : "");
  const [pinMode, setPinMode] = useState<PinMode>(
    initialPin ? "on" : isEdit ? "off" : "auto",
  );
  const [gpsNote, setGpsNote] = useState("");
  const [captionNote, setCaptionNote] = useState("");
  const [captioning, setCaptioning] = useState(false);
  const [captionStep, setCaptionStep] = useState(0);
  const captionPhase = useRef<"wait" | "receive">("wait");
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [localError, setLocalError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [capturedAt, setCapturedAt] = useState("");
  const [preparing, setPreparing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickId = useRef(0);
  const titleTouched = useRef(initialTitle.trim().length > 0);
  const descriptionTouched = useRef(initialDescription.trim().length > 0);
  const suggestion = useRef({ title: "", description: "" });
  const captionAbort = useRef<AbortController | null>(null);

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

  useEffect(() => {
    const abort = captionAbort;
    return () => {
      abort.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!captioning) return;
    const id = window.setInterval(() => {
      setCaptionStep((step) => {
        if (captionPhase.current === "receive") return step;
        return (step + 1) % (CAPTION_STEPS.length - 1);
      });
    }, 1200);
    return () => window.clearInterval(id);
  }, [captioning]);

  function applyCaption(payload: CaptionResult, controller: AbortController) {
    if (controller.signal.aborted || captionAbort.current !== controller) return;
    if (payload.status === "unconfigured") {
      setCaptionNote("");
      return;
    }
    if (payload.status === "error") {
      setCaptionNote(payload.error ? "" : "Couldn't suggest a title from this photograph.");
      if (payload.error) setLocalError(payload.error);
      return;
    }
    const next = fillCaption(
      { title: "", description: "" },
      { title: payload.title, description: payload.description },
      { title: titleTouched.current, description: descriptionTouched.current },
    );
    if (!titleTouched.current) {
      suggestion.current.title = next.title;
      setTitle(next.title);
    }
    if (!descriptionTouched.current) {
      suggestion.current.description = next.description;
      setDescription(next.description);
    }
    const filled =
      (!titleTouched.current && next.title.length > 0) ||
      (!descriptionTouched.current && next.description.length > 0);
    setCaptionNote(filled ? "Suggested from the photograph. Edit anything that's wrong." : "");
  }

  async function requestCaption(file: File, controller: AbortController) {
    try {
      const body = new FormData();
      body.set("image", file);
      const response = await fetch("/log/describe", {
        method: "POST",
        body,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      captionPhase.current = "receive";
      setCaptionStep(CAPTION_STEPS.length - 1);
      const payload = (await response.json()) as CaptionResult;
      if (controller.signal.aborted) return;
      if (response.status === 413) {
        setCaptionNote("That photograph was too large to analyse. Try a smaller file.");
        return;
      }
      if (!response.ok && response.status !== 400) {
        setCaptionNote("Couldn't suggest a title from this photograph.");
        return;
      }
      if (
        payload.status !== "ok" &&
        payload.status !== "empty" &&
        payload.status !== "unconfigured" &&
        payload.status !== "error"
      ) {
        setCaptionNote("Couldn't suggest a title from this photograph.");
        return;
      }
      applyCaption(
        {
          status: payload.status,
          title: typeof payload.title === "string" ? payload.title : "",
          description: typeof payload.description === "string" ? payload.description : "",
          error: typeof payload.error === "string" ? payload.error : undefined,
        },
        controller,
      );
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
        return;
      }
      setCaptionNote("Couldn't suggest a title from this photograph.");
    } finally {
      if (!controller.signal.aborted && captionAbort.current === controller) {
        setCaptioning(false);
      }
    }
  }

  function startCaption() {
    if (!captionEnabled || !selectedFile || captioning) return;
    captionAbort.current?.abort();
    const controller = new AbortController();
    captionAbort.current = controller;
    captionPhase.current = "wait";
    setCaptionStep(0);
    setCaptioning(true);
    setCaptionNote("");
    setLocalError("");
    void requestCaption(selectedFile, controller);
  }

  async function onFile(file: File | null) {
    const currentPick = ++pickId.current;
    onPickFile();
    setLocalError("");
    setGpsNote("");
    setCapturedAt("");
    captionAbort.current?.abort();
    captionAbort.current = null;
    setCaptioning(false);
    setCaptionNote("");
    setSelectedFile(null);
    setPreparing(false);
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
    setPreparing(true);
    try {
      const [gps, exif, uploadFile] = await Promise.all([
        exifr.gps(file).catch(() => null),
        exifr.parse(file, { pick: ["DateTimeOriginal", "CreateDate"] }).catch(() => null),
        shrinkPhotograph(file),
      ]);
      if (currentPick !== pickId.current) return;
      const taken = exif?.DateTimeOriginal ?? exif?.CreateDate ?? null;
      if (taken instanceof Date && !Number.isNaN(taken.getTime())) {
        setCapturedAt(taken.toISOString());
      } else if (typeof taken === "string" && taken.trim()) {
        const parsed = new Date(taken);
        if (!Number.isNaN(parsed.getTime())) setCapturedAt(parsed.toISOString());
      }
      if (uploadFile !== file) assignInputFile(fileInput.current, uploadFile);
      setSelectedFile(uploadFile);
      const gpsPin = usableLatLng(gps?.latitude, gps?.longitude);
      if (gpsPin) {
        placePin(gpsPin, "on");
        setGpsNote("Location read from the photograph. Move the pin if the swim is off.");
        return;
      }
    } catch {
      if (currentPick !== pickId.current) return;
      setSelectedFile(null);
      setPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      setLocalError(
        "This photograph could not be prepared for upload. Save it as a JPEG and try again.",
      );
      return;
    } finally {
      if (currentPick === pickId.current) setPreparing(false);
    }
    if (coords) {
      setPinMode("on");
      setGpsNote("No location in this photograph. The current pin stays until you move or remove it.");
      return;
    }
    setPinMode("auto");
    setGpsNote("No location in this photograph. Drop a pin, or leave the map and we will check the file again.");
  }

  return (
    <form
      action={formAction}
      className="form-grid"
      onSubmit={(event) => {
        const chosen = fileInput.current?.files?.[0];
        if (preparing || localError || (chosen && chosen.size > MAX_DIRECT_UPLOAD_BYTES)) {
          event.preventDefault();
        }
      }}
    >
      {currentImageUrl ? (
        <span className="file-preview photo-frame">
          <Image src={currentImageUrl} alt="" fill unoptimized sizes="280px" />
        </span>
      ) : null}
      <label className="field">
        <span className="field-heading">
          {isEdit ? "Replace photograph" : "Photograph"}
          <span className="muted">· {MAX_UPLOAD_BYTES / (1024 * 1024)} MB</span>
        </span>
        <input
          ref={fileInput}
          className="file-input"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/avif"
          required={!isEdit}
          onChange={(event) => void onFile(event.target.files?.[0] ?? null)}
        />
      </label>
      {preview ? (
        // Local object URL from the file picker, before the photograph is stored.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="file-preview" src={preview} alt="" />
      ) : null}
      <div className="caption-fields">
        {captionEnabled && selectedFile ? (
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-quiet"
              disabled={captioning || pending}
              onClick={startCaption}
            >
              {captioning
                ? "Analysing…"
                : captionNote
                  ? "Analyse again"
                  : "Analyse the photograph"}
            </button>
          </div>
        ) : null}
        {captioning || captionNote ? (
          <p className={captioning ? "gps-note caption-live" : "gps-note"} aria-live="polite">
            {captioning ? CAPTION_STEPS[captionStep] : captionNote}
          </p>
        ) : null}
        {captioning ? (
          <>
            <input type="hidden" name="title" value={title} />
            <input type="hidden" name="description" value={description} />
          </>
        ) : null}
        <label className="field">
          <span>Title</span>
          <input
            name={captioning ? undefined : "title"}
            maxLength={120}
            value={title}
            placeholder="Optional"
            disabled={captioning}
            onChange={(event) => {
              const value = event.target.value;
              setTitle(value);
              titleTouched.current = value !== suggestion.current.title;
            }}
          />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea
            name={captioning ? undefined : "description"}
            maxLength={2000}
            value={description}
            placeholder="Optional"
            disabled={captioning}
            onChange={(event) => {
              const value = event.target.value;
              setDescription(value);
              descriptionTouched.current = value !== suggestion.current.description;
            }}
          />
        </label>
      </div>
      <div className="map-frame">
        <SwimMap
          mode="pick"
          value={coords}
          onChange={(next) => {
            placePin(next, "on");
            setGpsNote("Pin moved.");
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
      <input type="hidden" name="capturedAt" value={capturedAt} />
      <div className="row-actions">
        <button
          type="button"
          className="btn btn-quiet btn-small"
          onClick={() => {
            placePin(null, "off");
            setGpsNote("Pin removed.");
          }}
        >
          Remove pin
        </button>
        <button
          className="btn btn-brass"
          type="submit"
          disabled={pending || captioning || preparing || Boolean(localError)}
        >
          {preparing ? "Preparing…" : pending ? "Saving…" : isEdit ? "Save photograph" : "Add photograph"}
        </button>
      </div>
      {preparing ? <p className="gps-note">Preparing the photograph…</p> : null}
      {gpsNote ? <p className="gps-note">{gpsNote}</p> : null}
      {localError ? <p className="error-text" role="alert">{localError}</p> : null}
      {error ? <p className="error-text" role="alert">{error}</p> : null}
      {saved ? <p className="gps-note">{isEdit ? "Saved." : "Added to the log."}</p> : null}
    </form>
  );
}
