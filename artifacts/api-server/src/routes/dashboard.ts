import { Router } from "express";
import { db } from "@workspace/db";
import { salesTable, productsTable, embroideryJobsTable, printingJobsTable, invoicesTable, customersTable, categoriesTable, saleItemsTable } from "@workspace/db";
import { eq, gte, sql, and, lte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();
router.use(requireAuth);

router.get("/summary", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [salesTodayRow] = await db.select({ total: sql<number>`COALESCE(SUM(${salesTable.total}),0)` })
    .from(salesTable).where(gte(salesTable.createdAt, today));

  const [salesMonthRow] = await db.select({ total: sql<number>`COALESCE(SUM(${salesTable.total}),0)` })
    .from(salesTable).where(gte(salesTable.createdAt, monthStart));

  const [inventoryRow] = await db.select({ value: sql<number>`COALESCE(SUM(${productsTable.sellingPrice} * ${productsTable.stockQuantity}),0)` })
    .from(productsTable).where(eq(productsTable.isActive, true));

  const [lowStockRow] = await db.select({ cnt: sql<number>`COUNT(*)` })
    .from(productsTable).where(and(eq(productsTable.isActive, true), sql`${productsTable.stockQuantity} <= ${productsTable.reorderLevel}`));

  const [pendingEmbRow] = await db.select({ cnt: sql<number>`COUNT(*)` })
    .from(embroideryJobsTable).where(sql`${embroideryJobsTable.status} NOT IN ('COMPLETED','DELIVERED','CANCELLED')`);

  const [pendingPrnRow] = await db.select({ cnt: sql<number>`COUNT(*)` })
    .from(printingJobsTable).where(sql`${printingJobsTable.status} NOT IN ('COMPLETED','DELIVERED','CANCELLED')`);

  const [pendingInvRow] = await db.select({ cnt: sql<number>`COUNT(*)` })
    .from(invoicesTable).where(sql`${invoicesTable.status} != 'PAID'`);

  const [unpaidRow] = await db.select({ total: sql<number>`COALESCE(SUM(${invoicesTable.balance}),0)` })
    .from(invoicesTable).where(sql`${invoicesTable.status} != 'PAID'`);

  const [custRow] = await db.select({ cnt: sql<number>`COUNT(*)` }).from(customersTable);
  const [prodRow] = await db.select({ cnt: sql<number>`COUNT(*)` }).from(productsTable).where(eq(productsTable.isActive, true));

  res.json({
    salesToday: Number(salesTodayRow?.total ?? 0),
    salesThisMonth: Number(salesMonthRow?.total ?? 0),
    inventoryValue: Number(inventoryRow?.value ?? 0),
    lowStockCount: Number(lowStockRow?.cnt ?? 0),
    pendingEmbroideryJobs: Number(pendingEmbRow?.cnt ?? 0),
    pendingPrintingJobs: Number(pendingPrnRow?.cnt ?? 0),
    pendingInvoices: Number(pendingInvRow?.cnt ?? 0),
    unpaidBalance: Number(unpaidRow?.total ?? 0),
    totalCustomers: Number(custRow?.cnt ?? 0),
    totalProducts: Number(prodRow?.cnt ?? 0),
  });
});

router.get("/sales-chart", async (_req, res): Promise<void> => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const rows = await db.select({
    date: sql<string>`DATE(${salesTable.createdAt})`,
    total: sql<number>`COALESCE(SUM(${salesTable.total}),0)`,
    count: sql<number>`COUNT(*)`,
  }).from(salesTable)
    .where(gte(salesTable.createdAt, thirtyDaysAgo))
    .groupBy(sql`DATE(${salesTable.createdAt})`)
    .orderBy(sql`DATE(${salesTable.createdAt})`);

  res.json(rows);
});

router.get("/category-sales", async (_req, res): Promise<void> => {
  const rows = await db.select({
    category: sql<string>`COALESCE(${categoriesTable.name}, 'Uncategorized')`,
    total: sql<number>`COALESCE(SUM(${saleItemsTable.total}),0)`,
    count: sql<number>`COUNT(*)`,
  }).from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .groupBy(sql`COALESCE(${categoriesTable.name}, 'Uncategorized')`)
    .orderBy(sql`SUM(${saleItemsTable.total}) DESC`);

  res.json(rows);
});

export default router;
