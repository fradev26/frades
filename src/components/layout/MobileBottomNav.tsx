import { Link, useLocation } from "react-router-dom";
import { Car, Wallet, Activity, User, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { icon: Car, label: "Boeken", path: "/" },
  { icon: Wallet, label: "Wallet", path: "/portal/wallet" },
  { icon: Activity, label: "Activiteit", path: "/portal/activity" },
  { icon: User, label: "Account", path: "/portal/account" },
  { icon: Settings, label: "Voorkeuren", path: "/portal/preferences" },
];

const MobileBottomNav = () => {
  const location = useLocation();
  const { user, isLoading } = useAuth();

  // Only show for logged-in users on mobile
  if (isLoading || !user) return null;

  // Don't show on admin or chauffeur pages
  if (location.pathname.startsWith("/admin") || location.pathname.startsWith("/chauffeur")) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden safe-area-bottom">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors",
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
