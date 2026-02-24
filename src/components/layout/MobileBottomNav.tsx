import { Link, useLocation } from "react-router-dom";
import { Home, Car, Wallet, Activity, User, LogIn, Calendar, Euro, Plane, HelpCircle, LayoutDashboard, FileText, Briefcase } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { CustomerAIAssistant } from "@/components/ai/CustomerAIAssistant";

interface NavItem {
  icon: typeof Home;
  label: string;
  path: string;
  highlight?: boolean;
  scrollToBooking?: boolean;
}

const MobileBottomNav = () => {
  const location = useLocation();
  const { user, isLoading, isBusinessAccount } = useAuth();
  const { t } = useTranslation('navigation');
  const { t: td } = useTranslation('driver');

  const isDriverRoute = location.pathname.startsWith("/chauffeur");
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isTrackingRoute = location.pathname.startsWith("/track/");
  const isBusinessRoute = location.pathname.startsWith("/business");

  // Don't show on admin pages, tracking pages (has own fullscreen layout), driver pages (has own nav), or business pages (chat-centric layout)
  if (isAdminRoute || isTrackingRoute || isDriverRoute || isBusinessRoute) {
    return null;
  }

  // Don't show on auth page for guests
  if (!user && location.pathname === "/auth") {
    return null;
  }

  // Show AI chat inline for customer (non-business) routes
  const showAIChat = !isBusinessRoute && !isAdminRoute && !isDriverRoute;

  // Get nav items based on login status and current route
  const getNavItems = (): NavItem[] => {
    // Driver navigation
    if (isDriverRoute) {
      return [
        { icon: Home, label: td('nav.dashboard'), path: "/chauffeur" },
        { icon: Calendar, label: td('nav.schedule'), path: "/chauffeur/availability" },
        { icon: Euro, label: td('nav.earnings'), path: "/chauffeur/earnings" },
        { icon: User, label: td('nav.profile'), path: "/chauffeur/profile" },
      ];
    }

    // Guest user: Minimal navigation
    if (!user) {
      return [
        { icon: Home, label: t('bookRide'), path: "/" },
        { icon: HelpCircle, label: "FAQ", path: "/faq" },
        { icon: LogIn, label: t('login'), path: "/auth" },
      ];
    }
    
    // Business user: Business-specific navigation
    if (isBusinessAccount || isBusinessRoute) {
      return [
        { icon: LayoutDashboard, label: "Dashboard", path: "/business" },
        { icon: Briefcase, label: "Boekingen", path: "/business/bookings" },
        { icon: FileText, label: "Facturen", path: "/business/invoices" },
        { icon: User, label: "Profiel", path: "/business/profile" },
      ];
    }

    // Logged in customer: Full navigation (4 items max for mobile)
    return [
      { icon: Home, label: t('home'), path: "/" },
      { icon: Activity, label: t('activity'), path: "/portal/activity" },
      { icon: Wallet, label: t('wallet'), path: "/portal/wallet" },
      { icon: User, label: t('account'), path: "/portal/account" },
    ];
  };

  const navItems = getNavItems();

  const handleClick = (item: NavItem) => {
    if (item.scrollToBooking && location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Show loading skeleton or actual nav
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

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden pb-safe flex flex-col" style={{ top: 0 }}>
      {/* AI chat panel takes up all space above the nav */}
      {showAIChat && (
        <div className="flex-1 min-h-0 flex flex-col">
          <CustomerAIAssistant variant="mobile" />
        </div>
      )}
      <nav className="bg-background border-t border-border shrink-0">
        <div className="flex items-center justify-around h-16">
          {navItems.map((item) => {
            const isActive = item.path === "/" 
              ? location.pathname === "/" && !item.scrollToBooking
              : location.pathname === item.path;
            
            return (
              <Link
                key={`${item.path}-${item.label}`}
                to={item.path}
                onClick={() => handleClick(item)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-all active:scale-95",
                  item.highlight
                    ? "text-primary"
                    : isActive 
                      ? "text-primary" 
                      : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.highlight ? (
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 rounded-full blur-md" />
                    <div className="relative bg-primary text-primary-foreground p-2.5 rounded-full -mt-4 shadow-lg">
                      <item.icon className="w-5 h-5" />
                    </div>
                  </div>
                ) : (
                  <item.icon className={cn("w-5 h-5", isActive && "stroke-[2.5]")} />
                )}
                <span className={cn(
                  "text-[10px] font-medium",
                  item.highlight && "text-primary font-semibold"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MobileBottomNav;
