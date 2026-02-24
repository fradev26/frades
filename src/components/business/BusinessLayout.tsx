import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { BusinessSidebar } from "./BusinessSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { BusinessAIAssistant } from "./BusinessAIAssistant";
import { useIsMobile } from "@/hooks/use-mobile";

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

  const isMobile = useIsMobile();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SidebarProvider defaultOpen={true}>
        <div className="flex min-h-screen w-full">
          <BusinessSidebar companyName={companyName} />
          <SidebarInset className="flex-1">
            {/* Desktop: AI bar in header area */}
            {!isMobile && (
              <div className="flex items-center justify-between gap-4 p-4 pb-0">
                <BusinessAIAssistant />
                <NotificationBell />
              </div>
            )}
            {/* Mobile: notification bell only in header, AI bar floats at bottom */}
            {isMobile && (
              <div className="flex items-center justify-end p-4 pb-0">
                <NotificationBell />
              </div>
            )}
            <main className="p-6 lg:p-8 pt-4 pb-24 lg:pb-8">
              {children}
            </main>
            {/* Mobile: floating AI bar at bottom */}
            {isMobile && (
              <div className="fixed bottom-0 left-0 right-0 z-50 px-3 pb-3 pb-safe">
                <BusinessAIAssistant />
              </div>
            )}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
