import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const embroideryJobsTable = pgTable("embroidery_jobs", {
  id: serial("id").primaryKey(),
  jobNumber: text("job_number").notNull().unique(),
  customerId: integer("customer_id"),
  logoImageUrl: text("logo_image_url"),
  garmentType: text("garment_type"),
  logoPosition: text("logo_position"),
  threadColors: text("thread_colors"),
  stitchCount: integer("stitch_count"),
  quantity: integer("quantity").notNull().default(1),
  pricePerItem: real("price_per_item").notNull().default(0),
  total: real("total").notNull().default(0),
  status: text("status").notNull().default("PENDING"), // PENDING, DESIGNING, APPROVED, IN_PROGRESS, COMPLETED, DELIVERED, CANCELLED
  assignedTo: text("assigned_to"),
  dueDate: text("due_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertEmbroideryJobSchema = createInsertSchema(embroideryJobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEmbroideryJob = z.infer<typeof insertEmbroideryJobSchema>;
export type EmbroideryJob = typeof embroideryJobsTable.$inferSelect;
