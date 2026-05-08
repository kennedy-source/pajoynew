import { useState, useEffect } from "react";
import { useListSettings, useUpsertSetting, getListSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Save, Settings as SettingsIcon } from "lucide-react";

const COMPANY_SETTINGS = [
  { key: "company_name", label: "Company Name", placeholder: "PAJOY Apparel & Branding" },
  { key: "company_phone", label: "Phone Number", placeholder: "0724941099" },
  { key: "company_email", label: "Email Address", placeholder: "info@pajoy.co.ke" },
  { key: "company_address", label: "Physical Address", placeholder: "Nairobi, Kenya" },
  { key: "company_pin", label: "KRA PIN", placeholder: "P00000000A" },
  { key: "invoice_footer", label: "Invoice Footer Note", placeholder: "Thank you for your business!" },
  { key: "tax_rate", label: "Tax Rate (%)", placeholder: "16" },
  { key: "currency", label: "Currency", placeholder: "KSh" },
];

export default function Settings() {
  const { data: settings = [], isLoading } = useListSettings();
  const upsertMutation = useUpsertSetting();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (settings.length > 0) {
      const map: Record<string, string> = {};
      settings.forEach((s) => { map[s.key] = s.value; });
      setValues(map);
    }
  }, [settings]);

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setDirty((prev) => new Set(prev).add(key));
  };

  const handleSave = async (key: string) => {
    upsertMutation.mutate({ data: { key, value: values[key] || "" } }, {
      onSuccess: () => {
        toast({ title: "Saved", description: `${key} updated` });
        setDirty((prev) => { const next = new Set(prev); next.delete(key); return next; });
        queryClient.invalidateQueries({ queryKey: getListSettingsQueryKey() });
      },
      onError: () => toast({ variant: "destructive", title: "Failed to save" }),
    });
  };

  const handleSaveAll = async () => {
    const keys = Array.from(dirty);
    for (const key of keys) {
      await upsertMutation.mutateAsync({ data: { key, value: values[key] || "" } });
    }
    toast({ title: "All settings saved" });
    setDirty(new Set());
    queryClient.invalidateQueries({ queryKey: getListSettingsQueryKey() });
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure your business profile and preferences</p>
        </div>
        {dirty.size > 0 && (
          <Button onClick={handleSaveAll} disabled={upsertMutation.isPending} data-testid="button-save-all">
            <Save className="w-4 h-4 mr-2" />Save All Changes
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Loading...</div>
      ) : (
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-primary" />
            <CardTitle className="text-base">Company Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {COMPANY_SETTINGS.map(({ key, label, placeholder }) => (
              <div key={key} className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-sm font-medium text-foreground">{label}</label>
                  <Input
                    className="mt-1"
                    value={values[key] || ""}
                    onChange={(e) => handleChange(key, e.target.value)}
                    placeholder={placeholder}
                    data-testid={`input-${key}`}
                  />
                </div>
                {dirty.has(key) && (
                  <Button size="sm" variant="outline" onClick={() => handleSave(key)} className="mt-6 shrink-0" disabled={upsertMutation.isPending} data-testid={`button-save-${key}`}>
                    <Save className="w-3 h-3 mr-1" />Save
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
