import { useState } from "react";
import { useListExpenses, useCreateExpense, useDeleteExpense, getListExpensesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, DollarSign } from "lucide-react";

const schema = z.object({
  title: z.string().min(1, "Required"),
  category: z.string().optional(),
  amount: z.number().min(0),
  date: z.string().optional(),
  notes: z.string().optional(),
});

const CATEGORIES = ["Rent", "Utilities", "Supplies", "Salaries", "Transport", "Marketing", "Equipment", "Other"];

function fmt(n: number) { return `KSh ${(n || 0).toLocaleString()}`; }

export default function Expenses() {
  const { data: expenses = [], isLoading } = useListExpenses();
  const createMutation = useCreateExpense();
  const deleteMutation = useDeleteExpense();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: 0 },
  });

  const onSubmit = (values: z.infer<typeof schema>) => {
    createMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Expense recorded" });
        setOpen(false);
        form.reset({ amount: 0 });
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
      },
      onError: () => toast({ variant: "destructive", title: "Failed" }),
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this expense?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Deleted" }); queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() }); },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Expenses</h1><p className="text-muted-foreground text-sm mt-1">{expenses.length} entries</p></div>
        <Button onClick={() => setOpen(true)} data-testid="button-add-expense"><Plus className="w-4 h-4 mr-2" />Add Expense</Button>
      </div>

      <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center"><DollarSign className="w-5 h-5 text-red-600" /></div>
        <div><p className="text-sm text-muted-foreground">Total Expenses</p><p className="text-2xl font-bold" data-testid="stat-total">{fmt(total)}</p></div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      ) : expenses.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground"><DollarSign className="w-12 h-12 mx-auto mb-3 opacity-30" /><p className="font-medium">No expenses recorded yet</p></div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((e) => (
                <TableRow key={e.id} data-testid={`row-expense-${e.id}`}>
                  <TableCell className="font-medium">{e.title}</TableCell>
                  <TableCell>{e.category ? <Badge variant="secondary">{e.category}</Badge> : "—"}</TableCell>
                  <TableCell className="font-semibold text-red-600">{fmt(e.amount)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{new Date(e.createdAt!).toLocaleDateString()}</TableCell>
                  <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{e.description || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(e.id)} data-testid={`button-delete-${e.id}`}><Trash2 className="w-4 h-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Title *</FormLabel><FormControl><Input {...field} data-testid="input-title" /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem><FormLabel>Category</FormLabel>
                  <select {...field} className="w-full border rounded-md px-3 py-2 text-sm bg-background">
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormItem>
              )} />
              <FormField control={form.control} name="amount" render={({ field }) => (
                <FormItem><FormLabel>Amount (KSh) *</FormLabel><FormControl><Input type="number" min="0" {...field} onChange={(e) => field.onChange(Number(e.target.value))} data-testid="input-amount" /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea {...field} rows={2} /></FormControl></FormItem>
              )} />
              <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-save">Add Expense</Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
