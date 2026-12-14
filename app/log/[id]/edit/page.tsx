import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatchForm } from "@/components/catch-form";
import { ConfirmButton } from "@/components/confirm-button";
import { LogActions } from "@/components/log-actions";
import { LogImageButton } from "@/components/log-image-button";
import { LogPlace } from "@/components/log-place";
import { LogSettings } from "@/components/log-settings";
import { deleteCatch, deleteLog } from "@/app/log/actions";
import { requireOwner } from "@/lib/auth";
import { captionConfigured } from "@/lib/caption-config";
import { databaseConfigured } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { getLog, listCatches } from "@/lib/queries";
import { requestOrigin } from "@/lib/site";

type Params = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Edit log",
  robots: { index: false, follow: false },
};

export default async function EditLogPage({ params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const owner = await requireOwner();
  if (!databaseConfigured()) {
    return (
      <div className="page">
        <section className="notice">
          <h1>Edit log</h1>
          <p>This environment does not have a Neon database URL yet.</p>
        </section>
      </div>
    );
  }
  const log = await getLog(id);
  if (!log || log.ownerId !== owner.userId) notFound();
  const photos = await listCatches(log.id);
  const origin = await requestOrigin();

  return (
    <div className="page stack">
      <div>
        <p className="kicker">
          <Link href="/log">Your logs</Link>
        </p>
        <div className="log-title-row">
          <h1>{log.name}</h1>
          <div className="log-actions">
            <Link className="btn btn-quiet btn-small" href={`/log/${log.id}`}>
              View
            </Link>
            <LogActions url={`${origin}/s/${log.shareToken}`} logId={log.id} />
          </div>
        </div>
        <LogPlace placeName={log.placeName} websiteUrl={log.websiteUrl} />
        <p className="muted">Updated {formatDate(log.updatedAt)}</p>
      </div>
      <section className="panel">
        <h2>Details</h2>
        <LogSettings
          id={log.id}
          name={log.name}
          placeName={log.placeName}
          websiteUrl={log.websiteUrl}
          visibility={log.visibility}
        />
      </section>
      <section className="panel">
        <h2>Add a photograph</h2>
        <CatchForm logId={log.id} captionEnabled={captionConfigured()} />
      </section>
      <section>
        <h2 className="serif" style={{ fontSize: "2rem" }}>
          Photographs
        </h2>
        {photos.length === 0 ? (
          <p className="muted">None yet.</p>
        ) : (
          <>
            <p className="muted">
              Set one photograph as the log image. Listings show that photograph, and only one can
              be set at a time. With none set, listings show the first photograph.
            </p>
            <ul className="ledger">
              {photos.map((photo) => {
                const isLogImage = log.coverCatchId === photo.id;
                return (
                  <li key={photo.id}>
                    <div className="ledger-row">
                      <span className="thumb">
                        <Image src={`/media/${photo.id}`} alt="" fill unoptimized sizes="112px" />
                      </span>
                      <span className="photo-summary">
                        <h2 style={{ fontSize: "1.4rem" }}>{photo.title || "Untitled photograph"}</h2>
                        {isLogImage ? <span className="badge badge-cover">Log image</span> : null}
                        <span className="ledger-meta">
                          {photo.latitude != null ? "Pinned" : "No pin"} · {formatDate(photo.createdAt)}
                        </span>
                      </span>
                      <span className="row-actions">
                        <LogImageButton logId={log.id} catchId={photo.id} isLogImage={isLogImage} />
                        <Link className="btn btn-quiet btn-small" href={`/log/${log.id}/catch/${photo.id}`}>
                          Edit
                        </Link>
                        <form action={deleteCatch}>
                          <input type="hidden" name="logId" value={log.id} />
                          <input type="hidden" name="catchId" value={photo.id} />
                          <ConfirmButton
                            title={
                              photo.title ? `Delete “${photo.title}”?` : "Delete this photograph?"
                            }
                            message="This removes the photograph from the log."
                            confirm="Delete it"
                          >
                            Delete
                          </ConfirmButton>
                        </form>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      <section className="panel danger-zone">
        <h2>Delete log</h2>
        <p>This removes the log, its photographs, and the share link.</p>
        <form action={deleteLog}>
          <input type="hidden" name="logId" value={log.id} />
          <ConfirmButton
            title={`Delete “${log.name}”?`}
            message="This removes the log, its photographs, and the share link."
            confirm="Delete the log"
          >
            Delete log
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
