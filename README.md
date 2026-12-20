# Hooked Here

A catch log for course fishing, and for every other kind of angling. Sign in, open a named log, and add photographs. A title, a note, and a map pin are optional. If the photograph has a location, that becomes the starting pin and you can move it.

Public logs are listed on `/catchlog`. Private logs stay off that page. Every log has a random share address at `/s/…` that opens it either way. Rotating the link retires the old address.

## Storage

Neon holds the logs and the fishing-spot catalogue. Countries and their spots are stored once for every environment, not per branch key. The spots pages read that catalogue when they are built and keep it until the `fishing-spots` cache tag is cleared. Country pages, pin types, and map copy live in the database. The fishing spots page keeps the United Kingdom and France cards, then a globe of every country that has approved places. Signed-in anglers can submit a place and choose any country from the list. Those submissions are stored with the submitting user and stay pending until they are reviewed. Pending rows stay off the maps, and they stay in the catalogue when the seed lists are refreshed. Uploaded photographs go to the private Vercel Blob store `hooked-here` and are served through `/media` after a permission check.

Production data uses the branch key `production`. Preview deployments and local development use `preview/<git-branch>` or `development/<git-branch>`, on both the database rows and the blob folder. They can share one database and one blob store without mixing. `DATA_BRANCH_KEY` can rename a non-production partition, and it cannot point at production.

The schema is created on first use, so a fresh Neon preview branch gets the tables when the app connects.

## Photographs

Uploads over 15 MB are refused. Photographs larger than 4 MB are resized in the browser first, because Vercel rejects request bodies over 4.5 MB. Anything larger than 2048 pixels on the long edge is resized, converted to WebP, and compressed toward 1.5 MB. Location and capture time are read from the photograph before that metadata is stripped.

After a photograph is chosen, Analyse the photograph can suggest a title and a description. The suggestion is filled into the form for editing and is stored only when the photograph is saved. It stays off until `AI_GATEWAY_API_KEY` is set.

## Services

- Clerk for register and sign in. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
- Vercel Analytics.
- Sentry project `hooked-here` in org `me-or0`. Events send when `SENTRY_DSN` or `NEXT_PUBLIC_SENTRY_DSN` is set. Source map uploads also need `SENTRY_AUTH_TOKEN`.
- Vercel Blob via `BLOB_STORE_ID` on Vercel. Local uploads also need `BLOB_READ_WRITE_TOKEN`.
- Vercel AI Gateway for photograph captions. Set `AI_GATEWAY_API_KEY` locally and on the Vercel project. `CATCH_VISION_MODEL` overrides the vision model; otherwise the app uses `google/gemini-3.5-flash-lite`.

See `.env.example`.
