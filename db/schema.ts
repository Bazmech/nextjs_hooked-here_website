import {
  doublePrecision,
  index,
  pgTable,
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
