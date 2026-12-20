export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_EDGE = 2048;
// Vercel Functions reject bodies over 4.5 MB by default. Leave room for the
// rest of the multipart form so a photograph can still be posted through it.
export const MAX_DIRECT_UPLOAD_BYTES = 4_000_000;
