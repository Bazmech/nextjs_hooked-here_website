import {
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const catchLogs = pgTable(
  "catch_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    branchKey: text("branch_key").notNull(),
    ownerId: text("owner_id").notNull(),
    ownerLabel: text("owner_label"),
    name: text("name").notNull(),
    placeName: text("place_name"),
    websiteUrl: text("website_url"),
    visibility: text("visibility").$type<"private" | "public">().notNull().default("private"),
    coverCatchId: uuid("cover_catch_id"),
    shareToken: text("share_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("catch_logs_share_token_key").on(table.shareToken),
    index("catch_logs_public_idx").on(table.branchKey, table.visibility, table.updatedAt),
    index("catch_logs_owner_idx").on(table.branchKey, table.ownerId, table.updatedAt),
  ],
);

export const catches = pgTable(
  "catches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    branchKey: text("branch_key").notNull(),
    logId: uuid("log_id")
      .notNull()
      .references(() => catchLogs.id, { onDelete: "cascade" }),
    imagePathname: text("image_pathname").notNull(),
    title: text("title"),
    description: text("description"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    capturedAt: timestamp("captured_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("catches_log_idx").on(table.branchKey, table.logId, table.createdAt),
  ],
);

export const fishingCountries = pgTable(
  "fishing_countries",
  {
    code: text("code").notNull().primaryKey(),
    name: text("name").notNull(),
    iso3: text("iso3").notNull().default(""),
    description: text("description").notNull().default(""),
    searchPlaceholder: text("search_placeholder").notNull().default("Search by name"),
    sortOrder: integer("sort_order").notNull(),
    source: text("source").$type<"seed" | "submitted">().notNull().default("seed"),
    status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("approved"),
    submittedBy: text("submitted_by"),
    submittedByLabel: text("submitted_by_label"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("fishing_countries_sort_idx").on(table.sortOrder, table.name),
    index("fishing_countries_submitter_idx").on(table.submittedBy, table.createdAt),
    index("fishing_countries_status_idx").on(table.status, table.createdAt),
  ],
);

export const fishingCountryKinds = pgTable(
  "fishing_country_kinds",
  {
    country: text("country").notNull(),
    kind: text("kind").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.country, table.kind] }),
    index("fishing_country_kinds_country_idx").on(table.country, table.sortOrder),
  ],
);

export const fishingSpots = pgTable(
  "fishing_spots",
  {
    country: text("country").notNull(),
    id: text("id").notNull(),
    name: text("name").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    kind: text("kind").notNull(),
    note: text("note"),
    websiteUrl: text("website_url"),
    sortOrder: integer("sort_order").notNull(),
    source: text("source").$type<"seed" | "submitted">().notNull().default("seed"),
    status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("approved"),
    submittedBy: text("submitted_by"),
    submittedByLabel: text("submitted_by_label"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.country, table.id] }),
    index("fishing_spots_country_idx").on(table.country, table.sortOrder),
    index("fishing_spots_submitter_idx").on(table.submittedBy, table.createdAt),
    index("fishing_spots_status_idx").on(table.status, table.createdAt),
  ],
);
