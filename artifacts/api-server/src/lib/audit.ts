import { db } from "@workspace/db";
import { auditLogsTable } from "@workspace/db";
import { Request } from "express";

export async function logAudit(
  req: Request,
  action: string,
  entity: string,
  entityId?: string | number,
  oldValue?: unknown,
  newValue?: unknown,
) {
  try {
    await db.insert(auditLogsTable).values({
      userId: req.user?.id ?? null,
      action,
      entity,
      entityId: entityId != null ? String(entityId) : null,
      oldValue: oldValue != null ? JSON.stringify(oldValue) : null,
      newValue: newValue != null ? JSON.stringify(newValue) : null,
      ipAddress: req.ip ?? null,
    });
  } catch {
    // non-blocking
  }
}
