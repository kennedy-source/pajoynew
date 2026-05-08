import { Router } from "express";
import { db } from "@workspace/db";
import { invoicesTable, invoiceItemsTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateInvoiceBody, UpdateInvoiceBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { nextSequence } from "../lib/sequences";

const router = Router();
router.use(requireAuth);

router.get("/", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: invoicesTable.id,
      invoiceNumber: invoicesTable.invoiceNumber,
      customerId: invoicesTable.customerId,
      customerName: customersTable.name,
      quotationId: invoicesTable.quotationId,
      subtotal: invoicesTable.subtotal,
      discount: invoicesTable.discount,
      tax: invoicesTable.tax,
      total: invoicesTable.total,
      amountPaid: invoicesTable.amountPaid,
      balance: invoicesTable.balance,
      status: invoicesTable.status,
      dueDate: invoicesTable.dueDate,
      createdAt: invoicesTable.createdAt,
    })
    .from(invoicesTable)
    .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
    .orderBy(invoicesTable.createdAt);
  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { items, customerId, quotationId, discount = 0, tax = 0, dueDate } = parsed.data;
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const total = subtotal - discount + tax;
  const invNumber = await nextSequence("seq_invoices", "INV");

  const [invoice] = await db.insert(invoicesTable).values({
    invoiceNumber: invNumber,
    customerId: customerId ?? null,
    quotationId: quotationId ?? null,
    subtotal,
    discount,
    tax,
    total,
    amountPaid: 0,
    balance: total,
    status: "UNPAID",
    dueDate: dueDate ?? null,
  }).returning();

  for (const item of items) {
    await db.insert(invoiceItemsTable).values({
      invoiceId: invoice.id,
      itemName: item.itemName,
      description: item.description ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    });
  }

  res.status(201).json({ ...invoice, customerName: null });
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const rows = await db
    .select({
      id: invoicesTable.id,
      invoiceNumber: invoicesTable.invoiceNumber,
      customerId: invoicesTable.customerId,
      customerName: customersTable.name,
      quotationId: invoicesTable.quotationId,
      subtotal: invoicesTable.subtotal,
      discount: invoicesTable.discount,
      tax: invoicesTable.tax,
      total: invoicesTable.total,
      amountPaid: invoicesTable.amountPaid,
      balance: invoicesTable.balance,
      status: invoicesTable.status,
      dueDate: invoicesTable.dueDate,
      createdAt: invoicesTable.createdAt,
    })
    .from(invoicesTable)
    .leftJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
    .where(eq(invoicesTable.id, id)).limit(1);

  if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
  const invItems = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, id));
  res.json({ ...rows[0], items: invItems });
});

router.patch("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const current = await db.select().from(invoicesTable).where(eq(invoicesTable.id, id)).limit(1);
  if (!current[0]) { res.status(404).json({ error: "Not found" }); return; }

  const updates: Partial<typeof invoicesTable.$inferInsert> = {};
  if (parsed.data.dueDate != null) updates.dueDate = parsed.data.dueDate;
  if (parsed.data.amountPaid != null) {
    updates.amountPaid = parsed.data.amountPaid;
    updates.balance = Math.max(0, current[0].total - parsed.data.amountPaid);
    updates.status = parsed.data.amountPaid >= current[0].total ? "PAID" : parsed.data.amountPaid > 0 ? "PARTIAL" : "UNPAID";
  }
  if (parsed.data.status != null) updates.status = parsed.data.status;

  const [updated] = await db.update(invoicesTable).set(updates).where(eq(invoicesTable.id, id)).returning();
  res.json({ ...updated, customerName: null });
});

export default router;
