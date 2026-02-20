import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { BusinessSidebar } from "./BusinessSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { BusinessAIAssistant } from "./BusinessAIAssistant";

interface BusinessLayoutProps {
  children: React.ReactNode;
}

export function BusinessLayout({ children }: BusinessLayoutProps) {
  const { user } = useAuth();
  const [companyName, setCompanyName] = useState<string>();

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("company_name")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.company_name) setCompanyName(data.company_name);
      });
  }, [user]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SidebarProvider defaultOpen={true}>
        <div className="flex min-h-screen w-full">
          <BusinessSidebar companyName={companyName} />
          <SidebarInset className="flex-1">
            <div className="flex justify-end p-4 pb-0">
              <NotificationBell />
            </div>
            <main className="p-6 lg:p-8 pt-2 pb-24 lg:pb-8">
              {children}
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
      <BusinessAIAssistant />
    </div>
  );
}
