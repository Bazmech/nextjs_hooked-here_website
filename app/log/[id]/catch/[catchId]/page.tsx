import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatchForm } from "@/components/catch-form";
import { requireOwner } from "@/lib/auth";
import { captionConfigured } from "@/lib/caption-config";
import { isUuid } from "@/lib/ids";
import { getCatch } from "@/lib/queries";

type Params = { params: Promise<{ id: string; catchId: string }> };

export const metadata: Metadata = {
  title: "Edit photograph",
  robots: { index: false, follow: false },
};

export default async function EditCatchPage({ params }: Params) {
  const { id, catchId } = await params;
  if (!isUuid(id) || !isUuid(catchId)) notFound();
  const owner = await requireOwner();
  const row = await getCatch(catchId);
  if (!row || row.log.id !== id || row.log.ownerId !== owner.userId) notFound();

  return (
    <div className="page">
      <p className="kicker">
        <Link href={`/log/${id}/edit`}>{row.log.name}</Link>
      </p>
      <h1>{row.catch.title || "Untitled photograph"}</h1>
      <section className="panel" style={{ maxWidth: "46rem" }}>
        <CatchForm
          logId={id}
          catchId={catchId}
          currentImageUrl={`/media/${catchId}`}
          initialTitle={row.catch.title ?? ""}
          initialDescription={row.catch.description ?? ""}
          initialLatitude={row.catch.latitude}
          initialLongitude={row.catch.longitude}
          captionEnabled={captionConfigured()}
        />
      </section>
    </div>
  );
}
