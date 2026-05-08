import { useState } from "react";
import { useListCustomers, useCreateCustomer, useUpdateCustomer, useDeleteCustomer, getListCustomersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Users, Search } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  schoolName: z.string().optional(),
  customerType: z.string().optional(),
});

type CustomerForm = z.infer<typeof schema>;

export default function Customers() {
  const { data: customers = [], isLoading } = useListCustomers();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [search, setSearch] = useState("");

  const form = useForm<CustomerForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", address: "", schoolName: "", customerType: "individual" },
  });

  const filtered = customers.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search));

  const openCreate = () => { setEditing(null); form.reset({ name: "", email: "", phone: "", address: "", schoolName: "", customerType: "individual" }); setOpen(true); };
  const openEdit = (c: any) => { setEditing(c); form.reset({ name: c.name, email: c.email || "", phone: c.phone || "", address: c.address || "", schoolName: c.schoolName || "", customerType: c.customerType || "individual" }); setOpen(true); };

  const onSubmit = (values: CustomerForm) => {
    const data = { ...values, email: values.email || undefined };
    const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    if (editing) {
      updateMutation.mutate({ id: editing.id, data }, {
        onSuccess: () => { toast({ title: "Customer updated" }); setOpen(false); invalidate(); },
        onError: () => toast({ variant: "destructive", title: "Failed to update" }),
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => { toast({ title: "Customer created" }); setOpen(false); form.reset(); invalidate(); },
        onError: () => toast({ variant: "destructive", title: "Failed to create" }),
      });
    }
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete customer "${name}"?`)) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => { toast({ title: "Deleted" }); queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() }); },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Customers</h1><p className="text-muted-foreground text-sm mt-1">{customers.length} total customers</p></div>
        <Button onClick={openCreate} data-testid="button-add-customer"><Plus className="w-4 h-4 mr-2" />Add Customer</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search" />
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground"><Users className="w-12 h-12 mx-auto mb-3 opacity-30" /><p className="font-medium">No customers found</p></div>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>School</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id} data-testid={`row-customer-${c.id}`}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.phone || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{c.email || "—"}</TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize">{(c as any).customerType || "individual"}</Badge></TableCell>
                  <TableCell>{c.schoolName || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(c)} data-testid={`button-edit-${c.id}`}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(c.id, c.name)} data-testid={`button-delete-${c.id}`}><Trash2 className="w-4 h-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Customer" : "New Customer"}</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              {[
                { name: "name" as const, label: "Full Name" },
                { name: "phone" as const, label: "Phone" },
                { name: "email" as const, label: "Email" },
                { name: "address" as const, label: "Address" },
                { name: "schoolName" as const, label: "School Name (optional)" },
              ].map(({ name, label }) => (
                <FormField key={name} control={form.control} name={name} render={({ field }) => (
                  <FormItem><FormLabel>{label}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              ))}
              <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? "Update" : "Create"}</Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
