import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiScansTable = pgTable("ai_scans", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url"),
  extractedText: text("extracted_text"),
  parsedItemsJson: text("parsed_items_json"),
  detectedTotal: real("detected_total"),
  confidence: real("confidence"),
  status: text("status").notNull().default("PENDING"), // PENDING, CONFIRMED, REJECTED
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAiScanSchema = createInsertSchema(aiScansTable).omit({ id: true, createdAt: true });
export type InsertAiScan = z.infer<typeof insertAiScanSchema>;
export type AiScan = typeof aiScansTable.$inferSelect;
