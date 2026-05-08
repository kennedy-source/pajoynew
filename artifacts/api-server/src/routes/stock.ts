import { Router } from "express";
import { db } from "@workspace/db";
import { stockMovementsTable, productsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateStockMovementBody, ListStockMovementsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { logAudit } from "../lib/audit";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res): Promise<void> => {
  const qp = ListStockMovementsQueryParams.safeParse(req.query);
  const { productId } = qp.success ? qp.data : {};

  const rows = await db
    .select({
      id: stockMovementsTable.id,
      productId: stockMovementsTable.productId,
      productName: productsTable.name,
      type: stockMovementsTable.type,
      quantity: stockMovementsTable.quantity,
      reason: stockMovementsTable.reason,
      reference: stockMovementsTable.reference,
      userId: stockMovementsTable.userId,
      createdAt: stockMovementsTable.createdAt,
    })
    .from(stockMovementsTable)
    .leftJoin(productsTable, eq(stockMovementsTable.productId, productsTable.id))
    .where(productId ? eq(stockMovementsTable.productId, productId) : undefined)
    .orderBy(stockMovementsTable.createdAt);

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateStockMovementBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const product = await db.select().from(productsTable).where(eq(productsTable.id, parsed.data.productId)).limit(1);
  if (!product[0]) { res.status(404).json({ error: "Product not found" }); return; }

  const inserted = await db.insert(stockMovementsTable).values({
    ...parsed.data,
    userId: req.user?.id ?? null,
  }).returning();

  // Update stock quantity
  let newQty = product[0].stockQuantity;
  if (parsed.data.type === "IN" || parsed.data.type === "RETURN") {
    newQty += parsed.data.quantity;
  } else if (parsed.data.type === "OUT") {
    newQty -= parsed.data.quantity;
  } else if (parsed.data.type === "ADJUSTMENT") {
    newQty = parsed.data.quantity;
  }

  await db.update(productsTable).set({ stockQuantity: newQty }).where(eq(productsTable.id, parsed.data.productId));
  await logAudit(req, "STOCK_MOVEMENT", "Product", parsed.data.productId, { qty: product[0].stockQuantity }, { qty: newQty, type: parsed.data.type });

  res.status(201).json({ ...inserted[0], productName: product[0].name });
});

export default router;
