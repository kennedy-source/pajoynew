import { useListPayments } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard } from "lucide-react";

function fmt(n: number) { return `KSh ${(n || 0).toLocaleString()}`; }

export default function Payments() {
  const { data: payments = [], isLoading } = useListPayments();

  const total = payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-muted-foreground text-sm mt-1">{payments.length} payment records</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Total Received</p>
          <p className="text-xl font-bold mt-1 text-emerald-600" data-testid="stat-total-received">{fmt(total)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Cash Payments</p>
          <p className="text-xl font-bold mt-1" data-testid="stat-cash">{fmt(payments.filter((p) => p.method === "CASH").reduce((s, p) => s + p.amount, 0))}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">M-Pesa Payments</p>
          <p className="text-xl font-bold mt-1" data-testid="stat-mpesa">{fmt(payments.filter((p) => p.method === "MPESA").reduce((s, p) => s + p.amount, 0))}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      ) : payments.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No payments recorded yet</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id} data-testid={`row-payment-${p.id}`}>
                  <TableCell className="font-medium">{(p as any).customerName || "—"}</TableCell>
                  <TableCell className="font-semibold text-emerald-600">{fmt(p.amount)}</TableCell>
                  <TableCell><Badge variant="secondary">{p.method}</Badge></TableCell>
                  <TableCell className="font-mono text-sm">{p.reference || "—"}</TableCell>
                  <TableCell><Badge className="bg-emerald-100 text-emerald-700">{p.status}</Badge></TableCell>
                  <TableCell className="text-muted-foreground text-sm">{new Date(p.createdAt!).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
