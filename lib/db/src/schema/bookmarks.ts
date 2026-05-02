import { pgTable, serial, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { resourcesTable } from "./resources";

export const bookmarksTable = pgTable("bookmarks", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  resourceId: integer("resource_id").notNull().references(() => resourcesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("bookmarks_session_resource_unique").on(t.sessionId, t.resourceId),
]);

export const insertBookmarkSchema = createInsertSchema(bookmarksTable).omit({ id: true, createdAt: true });
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type Bookmark = typeof bookmarksTable.$inferSelect;
