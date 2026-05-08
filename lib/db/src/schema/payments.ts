import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id"),
  invoiceId: integer("invoice_id"),
  customerId: integer("customer_id"),
  amount: real("amount").notNull(),
  method: text("method").notNull().default("CASH"),
  status: text("status").notNull().default("COMPLETED"),
  reference: text("reference"),
  pesapalTrackingId: text("pesapal_tracking_id"),
  pesapalMerchantReference: text("pesapal_merchant_reference"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({ id: true, createdAt: true });
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
