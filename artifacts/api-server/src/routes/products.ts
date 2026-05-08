import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, categoriesTable } from "@workspace/db";
import { eq, and, lte, ilike, sql } from "drizzle-orm";
import { CreateProductBody, ListProductsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res): Promise<void> => {
  const qp = ListProductsQueryParams.safeParse(req.query);
  const { categoryId, search, lowStock } = qp.success ? qp.data : {};

  const conditions = [];
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (lowStock === "true") conditions.push(lte(productsTable.stockQuantity, productsTable.reorderLevel));

  const rows = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      sku: productsTable.sku,
      description: productsTable.description,
      size: productsTable.size,
      color: productsTable.color,
      material: productsTable.material,
      gender: productsTable.gender,
      schoolName: productsTable.schoolName,
      buyingPrice: productsTable.buyingPrice,
      sellingPrice: productsTable.sellingPrice,
      stockQuantity: productsTable.stockQuantity,
      reorderLevel: productsTable.reorderLevel,
      imageUrl: productsTable.imageUrl,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const inserted = await db.insert(productsTable).values(parsed.data).returning();
  res.status(201).json({ ...inserted[0], categoryName: null });
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const rows = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      sku: productsTable.sku,
      description: productsTable.description,
      size: productsTable.size,
      color: productsTable.color,
      material: productsTable.material,
      gender: productsTable.gender,
      schoolName: productsTable.schoolName,
      buyingPrice: productsTable.buyingPrice,
      sellingPrice: productsTable.sellingPrice,
      stockQuantity: productsTable.stockQuantity,
      reorderLevel: productsTable.reorderLevel,
      imageUrl: productsTable.imageUrl,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, id))
    .limit(1);
  if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(rows[0]);
});

router.patch("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updated = await db.update(productsTable).set(parsed.data).where(eq(productsTable.id, id)).returning();
  if (!updated[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...updated[0], categoryName: null });
});

router.delete("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.update(productsTable).set({ isActive: false }).where(eq(productsTable.id, id));
  res.json({ success: true });
});

export default router;
