import { Router } from "express";
import { db } from "@workspace/db";
import { productionOrdersTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateProductionOrderBody, UpdateProductionOrderBody, ListProductionOrdersQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { nextSequence } from "../lib/sequences";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res): Promise<void> => {
  const qp = ListProductionOrdersQueryParams.safeParse(req.query);
  const { status } = qp.success ? qp.data : {};

  const rows = await db
    .select({
      id: productionOrdersTable.id,
      orderNumber: productionOrdersTable.orderNumber,
      customerId: productionOrdersTable.customerId,
      customerName: customersTable.name,
      type: productionOrdersTable.type,
      status: productionOrdersTable.status,
      priority: productionOrdersTable.priority,
      startDate: productionOrdersTable.startDate,
      dueDate: productionOrdersTable.dueDate,
      completedDate: productionOrdersTable.completedDate,
      notes: productionOrdersTable.notes,
      createdAt: productionOrdersTable.createdAt,
    })
    .from(productionOrdersTable)
    .leftJoin(customersTable, eq(productionOrdersTable.customerId, customersTable.id))
    .where(status ? eq(productionOrdersTable.status, status) : undefined)
    .orderBy(productionOrdersTable.createdAt);
  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateProductionOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const orderNumber = await nextSequence("seq_production", "PRD");
  const [order] = await db.insert(productionOrdersTable).values({
    ...parsed.data,
    orderNumber,
    status: "PENDING",
  }).returning();
  res.status(201).json({ ...order, customerName: null });
});

router.patch("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateProductionOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updates: Partial<typeof productionOrdersTable.$inferInsert> = {};
  if (parsed.data.status != null) updates.status = parsed.data.status;
  if (parsed.data.priority != null) updates.priority = parsed.data.priority;
  if (parsed.data.completedDate != null) updates.completedDate = parsed.data.completedDate;
  if (parsed.data.notes != null) updates.notes = parsed.data.notes;
  const [updated] = await db.update(productionOrdersTable).set(updates).where(eq(productionOrdersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...updated, customerName: null });
});

export default router;
