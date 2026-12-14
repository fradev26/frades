import { NavLink } from "@/components/NavLink";
import { Link } from "react-router-dom";
import { 
  Calendar, Car, Users, UserCheck, Euro, Settings, LayoutDashboard, 
  FileText, PanelLeftClose, PanelLeft, Star, Receipt, MapPin, FileSpreadsheet, Scale
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import fradesLogo from "@/assets/frades-logo.png";

const menuItems = [
  { title: "Overzicht (taxi + APEX)", path: "/dashboard", icon: Scale },
  { title: "Dashboard", path: "/admin", icon: LayoutDashboard, end: true },
  { title: "Kalender", path: "/admin/calendar", icon: Calendar },
  { title: "Beschikbaarheid", path: "/admin/availability", icon: Calendar },
  { title: "Ritten", path: "/admin/rides", icon: Car },
  { title: "Live Kaart", path: "/admin/live-map", icon: MapPin },
  { title: "Wagens", path: "/admin/vehicles", icon: Car },
  { title: "Chauffeurs", path: "/admin/drivers", icon: Users },
  { title: "Klanten", path: "/admin/customers", icon: UserCheck },
  { title: "Beoordelingen", path: "/admin/ratings", icon: Star },
  { title: "Dagontvangsten", path: "/admin/daily-receipts", icon: Receipt },
  { title: "Omzet", path: "/admin/revenue", icon: Euro },
  { title: "Facturen", path: "/admin/invoices", icon: FileText },
  { title: "BTW-overzicht", path: "/admin/vat-report", icon: FileSpreadsheet },
  { title: "Chauffeur KPI", path: "/admin/driver-performance", icon: Users },
  { title: "Kost / Opbrengst", path: "/admin/profitability", icon: Scale },
  { title: "Prijzen", path: "/admin/pricing", icon: Euro },
];

export function AdminSidebar() {
  const { state, toggleSidebar, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";
  const isMobile = useIsMobile();

  const handleNavClick = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="border-b border-border p-4">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-8 w-auto" /></Link>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleSidebar}
            className="h-8 w-8"
          >
            {isCollapsed ? (
              <PanelLeft className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className={isCollapsed ? "sr-only" : ""}>
            Beheer
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink 
                      to={item.path} 
                      end={item.end}
                      className="flex items-center gap-3 px-3 py-2 rounded-md transition-colors hover:bg-secondary"
                      activeClassName="bg-primary/10 text-primary font-medium"
                      onClick={handleNavClick}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Instellingen">
              <NavLink 
                to="/admin/settings" 
                className="flex items-center gap-3 px-3 py-2 rounded-md transition-colors hover:bg-secondary"
                activeClassName="bg-primary/10 text-primary font-medium"
                onClick={handleNavClick}
              >
                <Settings className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span>Instellingen</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
