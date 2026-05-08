import { useState, useMemo } from "react";
import { useListProducts, useListCustomers, useCreateSale, getListSalesQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Minus, Trash2, ShoppingCart, Search, CreditCard } from "lucide-react";

function fmt(n: number) { return `KSh ${(n || 0).toLocaleString()}`; }

interface CartItem { productId: number; name: string; quantity: number; unitPrice: number; stock: number; }

const PAYMENT_METHODS = ["CASH", "MPESA", "CARD", "BANK_TRANSFER", "CHEQUE"];

export default function POS() {
  const { data: products = [] } = useListProducts();
  const { data: customers = [] } = useListCustomers();
  const createSale = useCreateSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState<string>("walkin");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [amountPaid, setAmountPaid] = useState("");
  const [discount, setDiscount] = useState(0);

  const filtered = useMemo(() =>
    products.filter((p) => p.isActive && p.stockQuantity > 0 && (search === "" || p.name.toLowerCase().includes(search.toLowerCase()))),
    [products, search]
  );

  const subtotal = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const total = subtotal - discount;
  const paid = parseFloat(amountPaid) || 0;
  const change = Math.max(0, paid - total);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity) { toast({ variant: "destructive", title: "Insufficient stock" }); return prev; }
        return prev.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { productId: product.id, name: product.name, quantity: 1, unitPrice: product.sellingPrice, stock: product.stockQuantity }];
    });
  };

  const updateQty = (productId: number, qty: number) => {
    if (qty <= 0) { setCart((prev) => prev.filter((i) => i.productId !== productId)); return; }
    setCart((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: Math.min(qty, i.stock) } : i));
  };

  const handleCheckout = () => {
    if (cart.length === 0) { toast({ variant: "destructive", title: "Cart is empty" }); return; }
    if (paid <= 0) { toast({ variant: "destructive", title: "Enter amount paid" }); return; }
    createSale.mutate({
      data: {
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
        customerId: customerId !== "walkin" ? Number(customerId) : undefined,
        discount,
        tax: 0,
        amountPaid: paid,
        paymentMethod,
      }
    }, {
      onSuccess: (sale) => {
        toast({ title: "Sale recorded!", description: `${sale.saleNumber} — ${fmt(sale.total)}` });
        setCart([]);
        setAmountPaid("");
        setDiscount(0);
        setCustomerId("walkin");
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      },
      onError: () => toast({ variant: "destructive", title: "Failed to record sale" }),
    });
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex gap-4">
      {/* Products Grid */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Point of Sale</h1>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search" />
        </div>
        <div className="flex-1 overflow-y-auto grid grid-cols-2 lg:grid-cols-3 gap-3 content-start">
          {filtered.map((p) => (
            <button key={p.id} onClick={() => addToCart(p)}
              className="text-left p-3 rounded-xl border bg-card hover:bg-primary/5 hover:border-primary/30 transition-all shadow-sm"
              data-testid={`product-card-${p.id}`}>
              <div className="font-medium text-sm truncate">{p.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{p.size && `${p.size} · `}Stock: {p.stockQuantity}</div>
              <div className="text-primary font-bold mt-2">{fmt(p.sellingPrice)}</div>
            </button>
          ))}
          {filtered.length === 0 && <div className="col-span-3 text-center py-12 text-muted-foreground">No products found</div>}
        </div>
      </div>

      {/* Cart Panel */}
      <div className="w-80 flex flex-col bg-card rounded-xl border shadow-sm p-4 gap-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Cart ({cart.length} items)</h2>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {cart.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">Add products to the cart</div>
          ) : cart.map((item) => (
            <div key={item.productId} className="flex items-center gap-2 p-2 rounded-lg bg-muted/40" data-testid={`cart-item-${item.productId}`}>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{item.name}</div>
                <div className="text-xs text-primary font-semibold">{fmt(item.unitPrice)}</div>
              </div>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => updateQty(item.productId, item.quantity - 1)}><Minus className="w-3 h-3" /></Button>
                <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => updateQty(item.productId, item.quantity + 1)}><Plus className="w-3 h-3" /></Button>
                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => setCart((c) => c.filter((i) => i.productId !== item.productId))}><Trash2 className="w-3 h-3" /></Button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t pt-3">
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger className="text-sm" data-testid="select-customer"><SelectValue placeholder="Walk-in Customer" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="walkin">Walk-in Customer</SelectItem>
              {customers.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <div className="flex gap-2 text-sm">
            <span className="text-muted-foreground flex-1">Discount (KSh)</span>
            <Input type="number" min="0" value={discount || ""} onChange={(e) => setDiscount(Number(e.target.value))} className="w-24 h-7 text-sm" data-testid="input-discount" />
          </div>

          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger className="text-sm" data-testid="select-payment-method"><SelectValue /></SelectTrigger>
            <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
          </Select>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmt(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-red-500"><span>Discount</span><span>-{fmt(discount)}</span></div>}
            <div className="flex justify-between font-bold text-base border-t pt-1"><span>TOTAL</span><span data-testid="text-total">{fmt(total)}</span></div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Amount Paid (KSh)</label>
            <Input type="number" min="0" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} className="mt-1" placeholder="0" data-testid="input-amount-paid" />
          </div>

          {paid > 0 && <div className="flex justify-between text-sm font-semibold text-emerald-600">
            <span>Change</span><span data-testid="text-change">{fmt(change)}</span>
          </div>}

          <Button className="w-full" onClick={handleCheckout} disabled={createSale.isPending || cart.length === 0} data-testid="button-checkout">
            <CreditCard className="w-4 h-4 mr-2" />
            {createSale.isPending ? "Processing..." : "Complete Sale"}
          </Button>
        </div>
      </div>
    </div>
  );
}
