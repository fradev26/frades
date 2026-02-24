import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Wallet, Activity, User, LogIn, HelpCircle, Menu, Sparkles, RotateCcw, Heart, LogOut, CalendarPlus, Car } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { CustomerAIAssistant } from "@/components/ai/CustomerAIAssistant";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import fradesLogo from "@/assets/frades-logo.png";
import BookingWizard from "@/components/booking/BookingWizard";

interface NavItem {
  icon: typeof Home;
  label: string;
  path: string;
}

const MobileBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoading, isBusinessAccount, signOut } = useAuth();
  const { t } = useTranslation('navigation');

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "book">("chat");
  const [displayName, setDisplayName] = useState("");
  const resetRef = useRef<(() => void) | null>(null);

  const isDriverRoute = location.pathname.startsWith("/chauffeur");
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isTrackingRoute = location.pathname.startsWith("/track/");
  const isBusinessRoute = location.pathname.startsWith("/business");

  // Fetch display name
  useEffect(() => {
    if (!user) { setDisplayName(""); return; }
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        setDisplayName(data?.full_name || user.email?.split("@")[0] || "");
      });
  }, [user]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate("/");
  };

  // Don't show on admin pages, tracking pages, driver pages, or business pages
  if (isAdminRoute || isTrackingRoute || isDriverRoute || isBusinessRoute) {
    return null;
  }

  // Don't show on auth page for guests
  if (!user && location.pathname === "/auth") {
    return null;
  }

  // Determine if this is a logged-in regular customer
  const isLoggedInCustomer = user && !isBusinessAccount;

  // Show loading skeleton
  if (isLoading) {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden pb-safe">
        <div className="flex items-center justify-around h-16">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-1 flex-1 h-full">
              <div className="w-5 h-5 bg-muted rounded animate-pulse" />
              <div className="w-10 h-2 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>
      </nav>
    );
  }

  // ========== LOGGED-IN CUSTOMER ==========
  if (isLoggedInCustomer) {
    const isHomePage = location.pathname === "/";

    const menuItems = [
      { icon: Car, label: t('book'), path: "/" },
      { icon: Activity, label: t('activity'), path: "/portal/activity" },
      { icon: Wallet, label: t('wallet'), path: "/portal/wallet" },
      { icon: User, label: t('account'), path: "/portal/account" },
      { icon: Heart, label: t('preferences'), path: "/portal/preferences" },
    ];

    const menuSheet = (
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="p-6 border-b border-border">
            <img src={fradesLogo} alt="FRADES" className="h-8 w-auto mb-3" />
            <p className="text-sm font-medium text-foreground">{displayName}</p>
          </div>
          <div className="py-2">
            {menuItems.map((item) => {
              const isActive = item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-6 py-3 text-sm transition-colors",
                    isActive
                      ? "text-primary bg-primary/5 font-medium"
                      : "text-foreground hover:bg-muted/50"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-border mt-2 pt-2 px-6">
            <p className="text-xs font-medium text-muted-foreground mb-1">{t('legal')}</p>
            {[
              { label: t('termsOfService'), path: '/terms' },
              { label: t('privacyPolicy'), path: '/privacy' },
              { label: t('cookiePolicy'), path: '/cookies' },
              { label: t('contact'), path: '/contact' },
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
          <div className="border-t border-border p-4 mt-auto absolute bottom-0 left-0 right-0">
            <Button
              variant="ghost"
              className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 gap-3"
              onClick={handleSignOut}
            >
              <LogOut className="h-5 w-5" />
              {t('logout')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    );

    // Homepage: fullscreen FradeX chat
    if (isHomePage) {
      return (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col bg-background overflow-hidden">
          <div className="bg-background border-b border-border shrink-0 overflow-hidden pt-safe">
            <div className="relative flex items-center justify-between px-4 h-14">
              <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setMenuOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
              <img src={fradesLogo} alt="FRADES" className="absolute left-1/2 -translate-x-1/2 h-7 w-auto" />
              <div className="flex items-center gap-1">
                {activeTab === "chat" && (
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" onClick={() => resetRef.current?.()}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
                <NotificationBell />
              </div>
            </div>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "chat" | "book")} className="px-4 pb-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="chat">{t('fradeXAssistant')}</TabsTrigger>
                <TabsTrigger value="book">{t('book')}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex-1 min-h-0 flex flex-col">
            {activeTab === "chat" ? (
              <CustomerAIAssistant variant="inline" onResetRef={resetRef} onSwitchToBook={() => setActiveTab("book")} />
            ) : (
              <div className="flex-1 overflow-y-auto p-4">
                <BookingWizard />
              </div>
            )}
          </div>
          {menuSheet}
        </div>
      );
    }

    // Other pages: compact header, no chat overlay
    return (
      <div className="fixed top-0 left-0 right-0 z-50 md:hidden bg-background border-b border-border pt-safe">
        <div className="relative flex items-center justify-between px-4 h-14">
          <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setMenuOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-base font-bold tracking-wide">FRADES</span>
          <div className="flex items-center gap-1">
            <NotificationBell />
          </div>
        </div>
        {menuSheet}
      </div>
    );
  }

  // ========== GUEST: Bottom nav tabs ==========
  const guestNavItems: NavItem[] = [
    { icon: Car, label: t('book'), path: "/" },
    { icon: HelpCircle, label: "FAQ", path: "/faq" },
    { icon: LogIn, label: t('login'), path: "/auth" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden pb-safe">
      <div className="flex items-center justify-around h-16">
        {guestNavItems.map((item) => {
          const isActive = item.path === "/"
            ? location.pathname === "/"
            : location.pathname === item.path;

          return (
            <Link
              key={`${item.path}-${item.label}`}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-all active:scale-95",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon className={cn("w-5 h-5", isActive && "stroke-[2.5]")} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
