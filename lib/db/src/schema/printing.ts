import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const printingJobsTable = pgTable("printing_jobs", {
  id: serial("id").primaryKey(),
  jobNumber: text("job_number").notNull().unique(),
  customerId: integer("customer_id"),
  designImageUrl: text("design_image_url"),
  printType: text("print_type"), // SCREEN_PRINTING, HEAT_PRESS, VINYL, SUBLIMATION, DTF, OTHER
  garmentType: text("garment_type"),
  position: text("position"),
  colors: text("colors"),
  quantity: integer("quantity").notNull().default(1),
  pricePerItem: real("price_per_item").notNull().default(0),
  total: real("total").notNull().default(0),
  status: text("status").notNull().default("PENDING"),
  assignedTo: text("assigned_to"),
  dueDate: text("due_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPrintingJobSchema = createInsertSchema(printingJobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPrintingJob = z.infer<typeof insertPrintingJobSchema>;
export type PrintingJob = typeof printingJobsTable.$inferSelect;
