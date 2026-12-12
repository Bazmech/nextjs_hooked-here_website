import { safeWebsiteUrl, websiteHost } from "@/lib/format";

export function LogPlace({
  placeName,
  websiteUrl,
}: {
  placeName: string | null;
  websiteUrl: string | null;
}) {
  const website = safeWebsiteUrl(websiteUrl);
  if (!placeName && !website) return null;
  const host = website ? websiteHost(website) : null;

  return (
    <p className="place-line">
      {placeName ? <span className="place-name">{placeName}</span> : null}
      {website && host ? (
        <a
          className="place-link"
          href={website}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          aria-label={`${host} (opens in a new tab)`}
        >
          {host}
        </a>
      ) : null}
    </p>
  );
}
