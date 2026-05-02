import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { topicsTable } from "./topics";

export const resourcesTable = pgTable("resources", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id").references(() => topicsTable.id),
  title: text("title").notNull(),
  type: text("type").notNull().default("pdf"),
  fileUrl: text("file_url"),
  description: text("description"),
  tags: text("tags").array().notNull().default([]),
  uploaderName: text("uploader_name"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertResourceSchema = createInsertSchema(resourcesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertResource = z.infer<typeof insertResourceSchema>;
export type Resource = typeof resourcesTable.$inferSelect;
