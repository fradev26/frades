import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { BusinessSidebar } from "./BusinessSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { BusinessAIAssistant } from "./BusinessAIAssistant";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { LogOut, Menu, RotateCcw, Plus, CalendarCheck, Plane, FileText, Building2, Users, Heart, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useTranslation } from "react-i18next";
import { Separator } from "@/components/ui/separator";
import fradesLogo from "@/assets/frades-logo.png";

interface BusinessLayoutProps {
  children: React.ReactNode;
}

export function BusinessLayout({ children }: BusinessLayoutProps) {
  const { user, signOut, isBusinessRider } = useAuth();
  const [companyName, setCompanyName] = useState<string>();
  const [fullName, setFullName] = useState<string>();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation('business');
  const [menuOpen, setMenuOpen] = useState(false);
  const chatResetRef = useRef<(() => void) | null>(null);

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("company_name, full_name")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.company_name) setCompanyName(data.company_name);
        if (data?.full_name) setFullName(data.full_name);
      });
  }, [user]);

  const isDashboard = location.pathname === "/business";

  const managerMenuItems = [
    { title: t('sidebar.newRide'), path: "/business/book", icon: Plus },
    { title: t('sidebar.myBookings'), path: "/business/bookings", icon: CalendarCheck },
    { title: t('sidebar.airportService'), path: "/business/book?type=airport", icon: Plane },
    { title: t('sidebar.teamMembers'), path: "/business/team", icon: Users },
    { title: t('sidebar.invoicing'), path: "/business/invoices", icon: FileText },
    { title: t('sidebar.preferences'), path: "/business/preferences", icon: Heart },
    { title: t('sidebar.companyProfile'), path: "/business/profile", icon: Building2 },
  ];

  const riderMenuItems = [
    { title: t('sidebar.newRide'), path: "/business/book", icon: Plus },
    { title: t('sidebar.myBookings'), path: "/business/bookings", icon: CalendarCheck },
    { title: t('sidebar.airportService'), path: "/business/book?type=airport", icon: Plane },
    { title: t('sidebar.preferences'), path: "/business/preferences", icon: Heart },
  ];

  const menuItems = isBusinessRider ? riderMenuItems : managerMenuItems;

  const mobileMenuSheet = (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <img src={fradesLogo} alt="FRADES" className="h-7 w-auto" />
          </SheetTitle>
          {(companyName || fullName) && (
            <p className="text-xs text-muted-foreground truncate">
              {[companyName, fullName].filter(Boolean).join(' — ')}
            </p>
          )}
        </SheetHeader>
        <nav className="flex flex-col p-2 gap-0.5">
          <Link
            to="/business"
            onClick={() => setMenuOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${isDashboard ? 'bg-secondary font-medium' : 'text-foreground hover:bg-secondary'}`}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span>FradeX</span>
          </Link>
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path.includes('?') && location.pathname + location.search === item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${isActive ? 'bg-secondary font-medium' : 'text-foreground hover:bg-secondary'}`}
              >
                <item.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border mt-2 pt-2 px-4">
          <p className="text-xs font-medium text-muted-foreground mb-1">{t('sidebar.legal', 'Juridisch')}</p>
          {[
            { label: t('sidebar.terms', 'Algemene voorwaarden'), path: '/terms' },
            { label: t('sidebar.privacy', 'Privacybeleid'), path: '/privacy' },
            { label: t('sidebar.cookies', 'Cookiebeleid'), path: '/cookies' },
            { label: t('sidebar.contact', 'Contact'), path: '/contact' },
            { label: 'FAQ', path: '/faq' },
          ].map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="mt-auto p-2 border-t border-border">
          <button
            onClick={() => { setMenuOpen(false); handleLogout(); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors w-full"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{t('sidebar.logout', 'Uitloggen')}</span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );

  if (isMobile) {
    if (isDashboard) {
      return (
        <div className="fixed inset-0 flex flex-col bg-background text-foreground">
          <header className="border-b border-border bg-background shrink-0 pt-safe overflow-hidden">
            <div className="relative flex items-center justify-between px-4 py-3">
              {mobileMenuSheet}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <img src={fradesLogo} alt="FRADES" className="h-7 w-auto" />
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-muted-foreground"
                  onClick={() => chatResetRef.current?.()}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <NotificationBell />
              </div>
            </div>
          </header>
          <BusinessAIAssistant variant="inline" onResetRef={chatResetRef} />
        </div>
      );
    }

    // Non-dashboard business pages on mobile: same menu sheet
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="border-b border-border bg-background shrink-0 pt-safe overflow-hidden">
          <div className="relative flex items-center justify-between px-4 py-3">
            {mobileMenuSheet}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img src={fradesLogo} alt="FRADES" className="h-7 w-auto" />
            </div>
            <NotificationBell />
          </div>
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
          <BusinessSidebar companyName={companyName} fullName={fullName} />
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
