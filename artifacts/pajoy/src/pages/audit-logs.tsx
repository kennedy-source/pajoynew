import { useListAuditLogs } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert } from "lucide-react";

const actionColors: Record<string, string> = {
  LOGIN: "bg-blue-100 text-blue-700",
  CREATE: "bg-emerald-100 text-emerald-700",
  UPDATE: "bg-amber-100 text-amber-700",
  DELETE: "bg-red-100 text-red-700",
  STOCK_MOVEMENT: "bg-purple-100 text-purple-700",
  CREATE_SALE: "bg-emerald-100 text-emerald-700",
};

export default function AuditLogs() {
  const { data: logs = [], isLoading } = useListAuditLogs();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">Complete record of all system actions</p>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ShieldAlert className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No audit logs yet</p>
          <p className="text-sm">Actions will appear here as they are performed</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Entity ID</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                  <TableCell className="font-medium">{(log as any).userName || `User #${log.userId}`}</TableCell>
                  <TableCell><Badge className={actionColors[log.action] || "bg-gray-100 text-gray-700"}>{log.action}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{log.entity}</TableCell>
                  <TableCell className="font-mono text-sm">{log.entityId || "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm font-mono">{log.ipAddress || "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm" data-testid={`text-date-${log.id}`}>{new Date(log.createdAt!).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
