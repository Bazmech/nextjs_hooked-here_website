export type ExportLog = {
  id: string;
  name: string;
  placeName: string | null;
  websiteUrl: string | null;
  visibility: "private" | "public";
  ownerLabel: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ExportCatch = {
  id: string;
  title: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  capturedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type LogExport = {
  exportedAt: string;
  log: {
    id: string;
    name: string;
    placeName: string | null;
    websiteUrl: string | null;
    visibility: "private" | "public";
    ownerLabel: string | null;
    createdAt: string;
    updatedAt: string;
  };
  photographs: Array<{
    id: string;
    title: string | null;
    description: string | null;
    latitude: number | null;
    longitude: number | null;
    capturedAt: string | null;
    createdAt: string;
    updatedAt: string;
    imagePath: string;
  }>;
};

export type ExportFormat = "json" | "csv";

function iso(value: Date | null) {
  return value ? value.toISOString() : null;
}

export function buildLogExport(
  log: ExportLog,
  photographs: ExportCatch[],
  exportedAt = new Date(),
): LogExport {
  return {
    exportedAt: exportedAt.toISOString(),
    log: {
      id: log.id,
      name: log.name,
      placeName: log.placeName,
      websiteUrl: log.websiteUrl,
      visibility: log.visibility,
      ownerLabel: log.ownerLabel,
      createdAt: log.createdAt.toISOString(),
      updatedAt: log.updatedAt.toISOString(),
    },
    photographs: photographs.map((photo) => ({
      id: photo.id,
      title: photo.title,
      description: photo.description,
      latitude: photo.latitude,
      longitude: photo.longitude,
      capturedAt: iso(photo.capturedAt),
      createdAt: photo.createdAt.toISOString(),
      updatedAt: photo.updatedAt.toISOString(),
      imagePath: `/media/${photo.id}`,
    })),
  };
}

export function exportFilename(name: string, format: ExportFormat, now = new Date()) {
  const slug =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "log";
  return `${slug}-${now.toISOString().slice(0, 10)}.${format}`;
}

function csvCell(value: string | number | null | undefined) {
  if (value == null) return "";
  const text = String(value);
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function logExportToJson(data: LogExport) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function logExportToCsv(data: LogExport) {
  const header = [
    "photograph_id",
    "title",
    "description",
    "latitude",
    "longitude",
    "captured_at",
    "created_at",
    "updated_at",
    "image_path",
    "log_id",
    "log_name",
    "log_place_name",
    "log_website_url",
    "log_visibility",
    "log_owner_label",
    "exported_at",
  ].join(",");

  const logCells = [
    csvCell(data.log.id),
    csvCell(data.log.name),
    csvCell(data.log.placeName),
    csvCell(data.log.websiteUrl),
    csvCell(data.log.visibility),
    csvCell(data.log.ownerLabel),
    csvCell(data.exportedAt),
  ];

  const rows =
    data.photographs.length === 0
      ? [[...Array(9).fill(""), ...logCells].join(",")]
      : data.photographs.map((photo) =>
          [
            csvCell(photo.id),
            csvCell(photo.title),
            csvCell(photo.description),
            csvCell(photo.latitude),
            csvCell(photo.longitude),
            csvCell(photo.capturedAt),
            csvCell(photo.createdAt),
            csvCell(photo.updatedAt),
            csvCell(photo.imagePath),
            ...logCells,
          ].join(","),
        );

  return `${header}\n${rows.join("\n")}\n`;
}

export function parseExportFormat(value: string | null): ExportFormat {
  return value === "csv" ? "csv" : "json";
}
