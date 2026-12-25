import { SidebarProvider, SidebarInset, useSidebar } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface AdminLayoutProps {
  children: React.ReactNode;
}

function AdminMobileHeader() {
  const { toggleSidebar } = useSidebar();
  const isMobile = useIsMobile();
  if (!isMobile) return null;
  return (
    <div className="sticky top-16 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-2 md:hidden">
      <Button variant="ghost" size="icon" onClick={toggleSidebar}>
        <Menu className="h-5 w-5" />
      </Button>
      <span className="text-sm font-semibold">Admin</span>
    </div>
  );
}

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-16">
        <SidebarProvider defaultOpen={true}>
          <div className="flex min-h-[calc(100vh-4rem)] w-full">
            <AdminSidebar />
            <SidebarInset className="flex-1 min-w-0">
              <AdminMobileHeader />
              <main className="p-3 md:p-6">
                {children}
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </div>
    </div>
  );
}
