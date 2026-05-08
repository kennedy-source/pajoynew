import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import POS from "@/pages/pos";
import Inventory from "@/pages/inventory";
import ProductFormPage from "@/pages/product-form";
import Stock from "@/pages/stock";
import Categories from "@/pages/categories";
import Customers from "@/pages/customers";
import Suppliers from "@/pages/suppliers";
import Sales from "@/pages/sales";
import SaleDetail from "@/pages/sale-detail";
import Payments from "@/pages/payments";
import Quotations from "@/pages/quotations";
import QuotationForm from "@/pages/quotation-form";
import QuotationDetail from "@/pages/quotation-detail";
import Invoices from "@/pages/invoices";
import InvoiceForm from "@/pages/invoice-form";
import InvoiceDetail from "@/pages/invoice-detail";
import Embroidery from "@/pages/embroidery";
import EmbroideryForm from "@/pages/embroidery-form";
import EmbroideryDetail from "@/pages/embroidery-detail";
import Printing from "@/pages/printing";
import PrintingForm from "@/pages/printing-form";
import PrintingDetail from "@/pages/printing-detail";
import Production from "@/pages/production";
import Expenses from "@/pages/expenses";
import AiReader from "@/pages/ai-reader";
import Reports from "@/pages/reports";
import Staff from "@/pages/staff";
import AuditLogs from "@/pages/audit-logs";
import Settings from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("pajoy_token");
    const publicPaths = ["/login", "/register"];
    if (!token && !publicPaths.includes(location)) {
      setLocation("/login");
    }
  }, [location, setLocation]);

  return <>{children}</>;
}

function Router() {
  return (
    <AuthGuard>
      <Layout>
        <Switch>
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/pos" component={POS} />
          <Route path="/inventory" component={Inventory} />
          <Route path="/products/new" component={() => <ProductFormPage />} />
          <Route path="/products/:id" component={({ params }) => <ProductFormPage id={parseInt(params.id)} />} />
          <Route path="/stock" component={Stock} />
          <Route path="/categories" component={Categories} />
          <Route path="/customers" component={Customers} />
          <Route path="/suppliers" component={Suppliers} />
          <Route path="/sales" component={Sales} />
          <Route path="/sales/:id" component={({ params }) => <SaleDetail id={parseInt(params.id)} />} />
          <Route path="/payments" component={Payments} />
          <Route path="/quotations/new" component={QuotationForm} />
          <Route path="/quotations/:id" component={({ params }) => <QuotationDetail id={parseInt(params.id)} />} />
          <Route path="/quotations" component={Quotations} />
          <Route path="/invoices/new" component={InvoiceForm} />
          <Route path="/invoices/:id" component={({ params }) => <InvoiceDetail id={parseInt(params.id)} />} />
          <Route path="/invoices" component={Invoices} />
          <Route path="/embroidery/new" component={EmbroideryForm} />
          <Route path="/embroidery/:id" component={({ params }) => <EmbroideryDetail id={parseInt(params.id)} />} />
          <Route path="/embroidery" component={Embroidery} />
          <Route path="/printing/new" component={PrintingForm} />
          <Route path="/printing/:id" component={({ params }) => <PrintingDetail id={parseInt(params.id)} />} />
          <Route path="/printing" component={Printing} />
          <Route path="/production" component={Production} />
          <Route path="/expenses" component={Expenses} />
          <Route path="/ai-reader" component={AiReader} />
          <Route path="/reports" component={Reports} />
          <Route path="/staff" component={Staff} />
          <Route path="/audit-logs" component={AuditLogs} />
          <Route path="/settings" component={Settings} />
          <Route path="/" component={() => { window.location.replace("/dashboard"); return null; }} />
          <Route component={NotFound} />
        </Switch>
      </Layout>
    </AuthGuard>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
