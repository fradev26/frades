import React from "react";
import { cn } from "@/lib/utils";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, User, Wallet, Activity, Settings, ChevronDown, Plane, Car, PartyPopper, Smartphone, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import fradesLogo from "@/assets/frades-logo.png";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import LanguageSwitcher from "./LanguageSwitcher";
import { CustomerAIAssistant } from "@/components/ai/CustomerAIAssistant";
import { useIsMobile } from "@/hooks/use-mobile";

const Header = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  (props, ref) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [hasScrolled, setHasScrolled] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAdmin, isDriver, isBusinessAccount, signOut, isLoading } = useAuth();
    const { t } = useTranslation('navigation');
    const isMobile = useIsMobile();

    // Hide header on mobile for logged-in regular customers (MobileBottomNav takes over)
    const isRegularCustomer = user && !isAdmin && !isDriver && !isBusinessAccount;
    const hideOnMobile = isRegularCustomer && isMobile;

    const [displayName, setDisplayName] = useState<string>("");

    const isHomePage = location.pathname === "/";

    // Fetch display name from profile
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

    // Scroll detection
    useEffect(() => {
      const handleScroll = () => {
        setHasScrolled(window.scrollY > 50);
      };

      window.addEventListener("scroll", handleScroll);
      return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const handleSignOut = async () => {
      await signOut();
      navigate("/");
    };

    const serviceItems = [
      { icon: Plane, label: t('airportTransfers'), path: "/services/airport-transfers" },
      { icon: Car, label: t('privateChauffeur'), path: "/services/private-chauffeur" },
      { icon: PartyPopper, label: t('horecaEvents'), path: "/services/horeca-events" },
      { icon: Smartphone, label: "App", path: "/services/mobile-app" },
    ];

    // Build nav items based on user role
    const getNavItems = () => {
      const items: { label: string; path: string }[] = [];
      
      const isAdminPage = location.pathname.startsWith("/admin");
      const isChauffeurPage = location.pathname === "/chauffeur";
      const hideBookingButton = isHomePage || isAdminPage || isChauffeurPage;
      
      if (!user) {
        // Guest navigation - individual links + services dropdown handled separately
        items.push({ label: t('aboutUs'), path: "/about" });
        // Services is rendered as dropdown, not here
        items.push({ label: t('business'), path: "/business/landing" });
        items.push({ label: t('contact'), path: "/contact" });
        items.push({ label: "FAQ", path: "/faq" });
      } else {
        // Logged-in navigation
        if (!hideBookingButton) {
          items.push({ label: t('bookRide'), path: "/" });
        }
        
        if (isBusinessAccount && !location.pathname.startsWith("/business")) {
          items.push({ label: "Business", path: "/business" });
        }
        if (isDriver && !isAdmin && !isChauffeurPage) {
          items.push({ label: "Chauffeur", path: "/chauffeur" });
        }
        if (isAdmin && !isAdminPage) {
          items.push({ label: "Admin", path: "/admin" });
        }
      }
      
      return items;
    };

    const navItems = getNavItems();

    // Check if user has special roles that need hamburger menu on mobile
    const hasSpecialRoles = isAdmin || isDriver || isBusinessAccount;

    const portalMenuItems = [
      { icon: Wallet, label: t('wallet'), path: "/portal/wallet" },
      { icon: Activity, label: t('activity'), path: "/portal/activity" },
      { icon: User, label: t('account'), path: "/portal/account" },
      { icon: Settings, label: t('preferences'), path: "/portal/preferences" },
    ];

    return (
      <header ref={ref} {...props} className={cn("fixed top-0 left-0 right-0 z-50 bg-background border-b border-border", hideOnMobile && "hidden md:block")}>
        <div className="w-full px-4 md:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <img 
                src={fradesLogo} 
                alt="FRADES" 
                className="h-10 w-auto"
              />
            </Link>

            {/* Desktop Center - AI Assistant */}
            <div className="hidden md:flex flex-1 justify-center px-4">
            {user && !location.pathname.startsWith("/business") && !location.pathname.startsWith("/admin") && !location.pathname.startsWith("/chauffeur") ? (
                <div className="w-full max-w-md">
                  <CustomerAIAssistant variant="desktop" />
                </div>
              ) : (
                <div />
              )}
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2 flex-shrink-0">
              {navItems.map((item) => (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant={location.pathname === item.path ? "taxi" : "ghost"}
                    size="sm"
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}

              {/* Services Dropdown - for guests and logged-in non-admin/driver */}
              {(!user || (!isAdmin && !isDriver)) && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={location.pathname.startsWith("/services") ? "taxi" : "ghost"}
                      size="sm"
                      className="gap-1"
                    >
                      {t('services')}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="center" className="w-56 p-2 bg-popover z-50">
                    {serviceItems.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-secondary transition-colors"
                      >
                        <item.icon className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-foreground">{item.label}</span>
                      </Link>
                    ))}
                  </PopoverContent>
                </Popover>
              )}

              {/* Auth buttons */}
              {!isLoading && (
                <>
                  {user ? (
                    <>
                      <LanguageSwitcher variant="compact" />
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="icon" className="ml-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-muted text-muted-foreground">
                                <User className="w-4 h-4" />
                              </AvatarFallback>
                            </Avatar>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-56 p-0 bg-popover">
                          {/* User Header */}
                          <div className="flex items-center gap-3 p-4 border-b border-border">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-muted text-muted-foreground">
                                <User className="w-5 h-5" />
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-foreground">
                              {displayName}
                            </span>
                          </div>
                          
                          {/* Menu Grid */}
                          <div className="grid grid-cols-2 gap-1 p-2">
                            {portalMenuItems.map((item) => (
                              <Link
                                key={item.path}
                                to={item.path}
                                className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-secondary transition-colors"
                              >
                                <item.icon className="w-6 h-6 text-muted-foreground" />
                                <span className="text-sm text-foreground">{item.label}</span>
                              </Link>
                            ))}
                          </div>
                          
                          {/* Sign Out */}
                          <div className="p-2 border-t border-border">
                            <Button
                              variant="ghost"
                              className="w-full justify-center text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={handleSignOut}
                            >
                              {t('logout')}
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </>
                  ) : (
                    <>
                      <LanguageSwitcher variant="compact" />
                      <Link to="/auth">
                        <Button variant="taxi" size="sm" className="ml-2">
                          {t('login')}
                        </Button>
                      </Link>
                    </>
                  )}
                </>
              )}
            </nav>

            {/* Mobile Navigation */}
            <div className="md:hidden flex items-center gap-2">
              {!isLoading && (
                <>
                  {user ? (
                    // Logged in: Show hamburger only if admin/driver, otherwise just sign out
                    hasSpecialRoles ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                      >
                        {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                      </Button>
                    ) : (
                      // Regular user: just show user avatar that opens sign out
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                                <User className="w-4 h-4" />
                              </AvatarFallback>
                            </Avatar>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-48 p-2 bg-popover">
                          <div className="text-sm text-muted-foreground px-2 py-1 mb-2">
                            {displayName}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={handleSignOut}
                          >
                            <LogOut className="w-4 h-4 mr-2" />
                            {t('logout')}
                          </Button>
                        </PopoverContent>
                      </Popover>
                    )
                  ) : null /* Login button moved to MobileBottomNav for guests */}
                </>
              )}
            </div>
          </div>

          {/* Mobile Dropdown Menu - Only for admin/driver */}
          {isMenuOpen && user && hasSpecialRoles && (
            <nav className="md:hidden py-4 border-t border-border animate-fade-in">
              <div className="flex flex-col gap-2">
                {/* Admin/Driver specific links */}
                {isAdmin && (
                  <Link to="/admin" onClick={() => setIsMenuOpen(false)}>
                    <Button
                      variant={location.pathname.startsWith("/admin") ? "taxi" : "ghost"}
                      className="w-full justify-start"
                    >
                      Admin Dashboard
                    </Button>
                  </Link>
                )}
                {isBusinessAccount && !isAdmin && (
                  <Link to="/business" onClick={() => setIsMenuOpen(false)}>
                    <Button
                      variant={location.pathname.startsWith("/business") ? "taxi" : "ghost"}
                      className="w-full justify-start"
                    >
                      <Briefcase className="w-4 h-4 mr-2" />
                      Business Dashboard
                    </Button>
                  </Link>
                )}
                {isDriver && !isAdmin && (
                  <Link to="/chauffeur" onClick={() => setIsMenuOpen(false)}>
                    <Button
                      variant={location.pathname === "/chauffeur" ? "taxi" : "ghost"}
                      className="w-full justify-start"
                    >
                      Chauffeur
                    </Button>
                  </Link>
                )}
                
                {/* Divider */}
                <div className="border-t border-border my-2" />
                
                {/* User info */}
                <div className="flex items-center gap-3 px-3 py-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-muted text-muted-foreground">
                      <User className="w-4 h-4" />
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground">
                    {displayName}
                  </span>
                </div>
                
                {/* Sign Out */}
                <Button
                  variant="ghost"
                  className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    handleSignOut();
                    setIsMenuOpen(false);
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {t('logout')}
                </Button>
              </div>
            </nav>
          )}
        </div>
      </header>
    );
  }
);

Header.displayName = "Header";

export default Header;
