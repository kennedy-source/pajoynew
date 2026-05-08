import { Router } from "express";
import { db } from "@workspace/db";
import { paymentsTable, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreatePaymentBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: paymentsTable.id,
      saleId: paymentsTable.saleId,
      invoiceId: paymentsTable.invoiceId,
      customerId: paymentsTable.customerId,
      customerName: customersTable.name,
      amount: paymentsTable.amount,
      method: paymentsTable.method,
      status: paymentsTable.status,
      reference: paymentsTable.reference,
      createdAt: paymentsTable.createdAt,
    })
    .from(paymentsTable)
    .leftJoin(customersTable, eq(paymentsTable.customerId, customersTable.id))
    .orderBy(paymentsTable.createdAt);
  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [inserted] = await db.insert(paymentsTable).values({
    ...parsed.data,
    status: "COMPLETED",
  }).returning();
  res.status(201).json({ ...inserted, customerName: null });
});

export default router;
