import type { MetadataRoute } from "next";
import { databaseConfigured } from "@/lib/db";
import { listPublicSitemapLogs } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const routes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/spots`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/spots/uk`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/spots/fr`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/catchlog`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];
  if (!databaseConfigured()) return routes;
  try {
    const logs = await listPublicSitemapLogs();
    for (const log of logs) {
      routes.push({
        url: `${base}/catchlog/${log.id}`,
        lastModified: log.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    return routes;
  }
  return routes;
}
