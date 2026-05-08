import { Router } from "express";
import { db } from "@workspace/db";
import { quotationsTable, quotationItemsTable, invoicesTable, invoiceItemsTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateQuotationBody, UpdateQuotationBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { nextSequence } from "../lib/sequences";

const router = Router();
router.use(requireAuth);

router.get("/", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: quotationsTable.id,
      quotationNumber: quotationsTable.quotationNumber,
      customerId: quotationsTable.customerId,
      customerName: customersTable.name,
      subtotal: quotationsTable.subtotal,
      discount: quotationsTable.discount,
      tax: quotationsTable.tax,
      total: quotationsTable.total,
      status: quotationsTable.status,
      validUntil: quotationsTable.validUntil,
      notes: quotationsTable.notes,
      createdAt: quotationsTable.createdAt,
    })
    .from(quotationsTable)
    .leftJoin(customersTable, eq(quotationsTable.customerId, customersTable.id))
    .orderBy(quotationsTable.createdAt);
  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateQuotationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { items, customerId, discount = 0, tax = 0, validUntil, notes } = parsed.data;
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const total = subtotal - discount + tax;
  const qNumber = await nextSequence("seq_quotations", "QUO");

  const [quotation] = await db.insert(quotationsTable).values({
    quotationNumber: qNumber,
    customerId: customerId ?? null,
    subtotal,
    discount,
    tax,
    total,
    status: "DRAFT",
    validUntil: validUntil ?? null,
    notes: notes ?? null,
    createdBy: req.user?.id ?? null,
  }).returning();

  for (const item of items) {
    await db.insert(quotationItemsTable).values({
      quotationId: quotation.id,
      itemName: item.itemName,
      description: item.description ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    });
  }

  res.status(201).json({ ...quotation, customerName: null });
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const rows = await db
    .select({
      id: quotationsTable.id,
      quotationNumber: quotationsTable.quotationNumber,
      customerId: quotationsTable.customerId,
      customerName: customersTable.name,
      subtotal: quotationsTable.subtotal,
      discount: quotationsTable.discount,
      tax: quotationsTable.tax,
      total: quotationsTable.total,
      status: quotationsTable.status,
      validUntil: quotationsTable.validUntil,
      notes: quotationsTable.notes,
      createdAt: quotationsTable.createdAt,
    })
    .from(quotationsTable)
    .leftJoin(customersTable, eq(quotationsTable.customerId, customersTable.id))
    .where(eq(quotationsTable.id, id)).limit(1);

  if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }

  const qItems = await db.select().from(quotationItemsTable).where(eq(quotationItemsTable.quotationId, id));
  res.json({ ...rows[0], items: qItems });
});

router.patch("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateQuotationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updates: Partial<typeof quotationsTable.$inferInsert> = {};
  if (parsed.data.status != null) updates.status = parsed.data.status;
  if (parsed.data.notes != null) updates.notes = parsed.data.notes;
  if (parsed.data.validUntil != null) updates.validUntil = parsed.data.validUntil;
  const [updated] = await db.update(quotationsTable).set(updates).where(eq(quotationsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...updated, customerName: null });
});

router.post("/:id/convert", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const rows = await db.select().from(quotationsTable).where(eq(quotationsTable.id, id)).limit(1);
  const quotation = rows[0];
  if (!quotation) { res.status(404).json({ error: "Not found" }); return; }

  const qItems = await db.select().from(quotationItemsTable).where(eq(quotationItemsTable.quotationId, id));
  const invNumber = await nextSequence("seq_invoices", "INV");

  const [invoice] = await db.insert(invoicesTable).values({
    invoiceNumber: invNumber,
    customerId: quotation.customerId,
    quotationId: id,
    subtotal: quotation.subtotal,
    discount: quotation.discount,
    tax: quotation.tax,
    total: quotation.total,
    amountPaid: 0,
    balance: quotation.total,
    status: "UNPAID",
    dueDate: null,
  }).returning();

  for (const item of qItems) {
    await db.insert(invoiceItemsTable).values({
      invoiceId: invoice.id,
      itemName: item.itemName,
      description: item.description ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.total,
    });
  }

  await db.update(quotationsTable).set({ status: "ACCEPTED" }).where(eq(quotationsTable.id, id));
  res.status(201).json({ ...invoice, customerName: null, quotationId: id });
});

export default router;
