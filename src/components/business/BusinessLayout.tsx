import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { BusinessSidebar } from "./BusinessSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { BusinessAIAssistant } from "./BusinessAIAssistant";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BusinessLayoutProps {
  children: React.ReactNode;
}

export function BusinessLayout({ children }: BusinessLayoutProps) {
  const { user, signOut } = useAuth();
  const [companyName, setCompanyName] = useState<string>();
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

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

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex items-center gap-3 p-4 pb-2">
          <div className="flex-1 min-w-0">
            <BusinessAIAssistant />
          </div>
          <NotificationBell />
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
        <main className="p-4 pt-2 pb-24">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SidebarProvider defaultOpen={true}>
        <div className="flex min-h-screen w-full">
          <BusinessSidebar companyName={companyName} />
          <SidebarInset className="flex-1">
            <div className="flex items-center justify-between gap-4 p-4 pb-0">
              <BusinessAIAssistant />
              <NotificationBell />
            </div>
            <main className="p-6 lg:p-8 pt-4 pb-8">
              {children}
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
