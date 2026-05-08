import { Router } from "express";
import { db } from "@workspace/db";
import { salesTable, saleItemsTable, productsTable, customersTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte } from "drizzle-orm";
import { CreateSaleBody, ListSalesQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { logAudit } from "../lib/audit";
import { nextSequence } from "../lib/sequences";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res): Promise<void> => {
  const qp = ListSalesQueryParams.safeParse(req.query);
  const { startDate, endDate } = qp.success ? qp.data : {};

  const conditions = [];
  if (startDate) conditions.push(gte(salesTable.createdAt, new Date(startDate)));
  if (endDate) conditions.push(lte(salesTable.createdAt, new Date(endDate)));

  const rows = await db
    .select({
      id: salesTable.id,
      saleNumber: salesTable.saleNumber,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      subtotal: salesTable.subtotal,
      discount: salesTable.discount,
      tax: salesTable.tax,
      total: salesTable.total,
      amountPaid: salesTable.amountPaid,
      balance: salesTable.balance,
      paymentStatus: salesTable.paymentStatus,
      paymentMethod: salesTable.paymentMethod,
      cashierId: salesTable.cashierId,
      cashierName: usersTable.name,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .leftJoin(usersTable, eq(salesTable.cashierId, usersTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(salesTable.createdAt);

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { items, customerId, discount = 0, tax = 0, amountPaid, paymentMethod } = parsed.data;

  // Calculate totals
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const total = subtotal - discount + tax;
  const balance = Math.max(0, total - amountPaid);
  const paymentStatus = amountPaid >= total ? "PAID" : amountPaid > 0 ? "PARTIAL" : "PENDING";

  const saleNumber = await nextSequence("seq_sales", "SAL");

  const [sale] = await db.insert(salesTable).values({
    saleNumber,
    customerId: customerId ?? null,
    subtotal,
    discount,
    tax,
    total,
    amountPaid,
    balance,
    paymentStatus,
    paymentMethod,
    cashierId: req.user?.id ?? null,
  }).returning();

  for (const item of items) {
    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    });
    // Reduce stock
    const product = await db.select().from(productsTable).where(eq(productsTable.id, item.productId)).limit(1);
    if (product[0]) {
      await db.update(productsTable).set({ stockQuantity: product[0].stockQuantity - item.quantity })
        .where(eq(productsTable.id, item.productId));
    }
  }

  await logAudit(req, "CREATE_SALE", "Sale", sale.id, null, { total, paymentMethod });
  res.status(201).json({ ...sale, customerName: null, cashierName: req.user?.name ?? null });
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const rows = await db
    .select({
      id: salesTable.id,
      saleNumber: salesTable.saleNumber,
      customerId: salesTable.customerId,
      customerName: customersTable.name,
      subtotal: salesTable.subtotal,
      discount: salesTable.discount,
      tax: salesTable.tax,
      total: salesTable.total,
      amountPaid: salesTable.amountPaid,
      balance: salesTable.balance,
      paymentStatus: salesTable.paymentStatus,
      paymentMethod: salesTable.paymentMethod,
      cashierId: salesTable.cashierId,
      cashierName: usersTable.name,
      createdAt: salesTable.createdAt,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(salesTable.customerId, customersTable.id))
    .leftJoin(usersTable, eq(salesTable.cashierId, usersTable.id))
    .where(eq(salesTable.id, id))
    .limit(1);

  if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }

  const saleItems = await db
    .select({
      id: saleItemsTable.id,
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      quantity: saleItemsTable.quantity,
      unitPrice: saleItemsTable.unitPrice,
      total: saleItemsTable.total,
    })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(eq(saleItemsTable.saleId, id));

  res.json({ ...rows[0], items: saleItems });
});

export default router;
