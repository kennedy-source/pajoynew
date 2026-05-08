import { Link, useLocation } from "wouter";
import { useGetMe } from "@workspace/api-client-react";
import { 
  LayoutDashboard, ShoppingCart, ReceiptText, 
  Package, Users, Building2, FileText, 
  Scissors, Printer, Factory, Calculator, 
  BarChart3, Settings, ShieldAlert, FileSearch,
  ChevronDown, ChevronRight, LogOut
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { 
    name: "Sales", icon: ShoppingCart, 
    children: [
      { name: "POS Terminal", href: "/pos" },
      { name: "Sales History", href: "/sales" },
      { name: "Payments", href: "/payments" },
    ]
  },
  {
    name: "Documents", icon: FileText,
    children: [
      { name: "Quotations", href: "/quotations" },
      { name: "Invoices", href: "/invoices" },
    ]
  },
  {
    name: "Jobs", icon: Scissors,
    children: [
      { name: "Embroidery", href: "/embroidery" },
      { name: "Printing", href: "/printing" },
      { name: "Production", href: "/production" },
    ]
  },
  {
    name: "Inventory", icon: Package,
    children: [
      { name: "Products", href: "/inventory" },
      { name: "Stock Movement", href: "/stock" },
      { name: "Categories", href: "/categories" },
    ]
  },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Suppliers", href: "/suppliers", icon: Building2 },
  {
    name: "Finance", icon: Calculator,
    children: [
      { name: "Expenses", href: "/expenses" },
      { name: "Reports", href: "/reports" },
    ]
  },
  { name: "AI Reader", href: "/ai-reader", icon: FileSearch },
  {
    name: "Admin", icon: Settings,
    children: [
      { name: "Staff", href: "/staff" },
      { name: "Audit Logs", href: "/audit-logs", icon: ShieldAlert },
      { name: "Settings", href: "/settings" },
    ]
  }
];

function NavGroup({ item, currentPath }: { item: any, currentPath: string }) {
  const isActive = item.href === currentPath || item.children?.some((child: any) => currentPath.startsWith(child.href));
  const [isOpen, setIsOpen] = useState(isActive);

  if (!item.children) {
    return (
      <Link href={item.href} className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
        currentPath === item.href ? "bg-primary text-primary-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}>
        <item.icon className="w-5 h-5" />
        {item.name}
      </Link>
    );
  }

  return (
    <div className="space-y-1">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors",
          isActive && !isOpen ? "text-primary" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        <div className="flex items-center gap-3">
          <item.icon className="w-5 h-5" />
          {item.name}
        </div>
        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
      {isOpen && (
        <div className="pl-10 space-y-1">
          {item.children.map((child: any) => (
            <Link key={child.href} href={child.href} className={cn(
              "block px-3 py-2 rounded-md text-sm font-medium transition-colors",
              currentPath === child.href ? "bg-primary/10 text-primary" : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            )}>
              {child.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { data: user } = useGetMe();

  const handleLogout = () => {
    localStorage.removeItem("pajoy_token");
    setLocation("/login");
  };

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col h-screen fixed left-0 top-0">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-2xl font-bold text-primary tracking-tight">PAJOY</h1>
        <p className="text-xs text-sidebar-foreground/60 font-medium">Smart Business System</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {NAV_ITEMS.map((item) => (
          <NavGroup key={item.name} item={item} currentPath={location} />
        ))}
      </nav>

      <div className="p-4 border-t border-sidebar-border bg-sidebar-accent/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-sidebar-foreground/60 capitalize">{user?.role?.toLowerCase()}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-md transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  
  if (location === "/login" || location === "/register") {
    return <main>{children}</main>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="ml-64 p-8 min-h-screen flex flex-col">
        {children}
      </div>
    </div>
  );
}
