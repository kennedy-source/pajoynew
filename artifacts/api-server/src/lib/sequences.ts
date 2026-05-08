import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function nextSequence(key: string, prefix: string): Promise<string> {
  const row = await db.select().from(settingsTable).where(eq(settingsTable.key, key)).limit(1);
  const current = row[0] ? parseInt(row[0].value, 10) : 0;
  const next = current + 1;
  const padded = String(next).padStart(5, "0");
  if (row[0]) {
    await db.update(settingsTable).set({ value: String(next) }).where(eq(settingsTable.key, key));
  } else {
    await db.insert(settingsTable).values({ key, value: String(next) });
  }
  const today = new Date();
  const year = today.getFullYear().toString().slice(2);
  return `${prefix}-${year}-${padded}`;
}
