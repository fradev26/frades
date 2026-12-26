import { NavLink } from "@/components/NavLink";
import { Link } from "react-router-dom";
import { 
  Calendar, Car, UserCheck, Euro, Settings, LayoutDashboard, 
  FileText, PanelLeftClose, PanelLeft, Receipt, MapPin, FileSpreadsheet, Scale,
  Sparkles, Warehouse, Briefcase, Radar, type LucideIcon,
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
import { ACTIVITIES, activityPath, type ActivityId } from "@/lib/activities";
import fradesLogo from "@/assets/frades-logo.png";

const ACTIVITY_ICONS: Record<ActivityId, LucideIcon> = {
  Taxi: Car, Detailing: Sparkles, "Collection Care": Warehouse, "Privé vervoer": Briefcase, Tracker: Radar,
};

// Left out on purpose, but still working by their address: Chauffeurs (/admin/drivers),
// Chauffeur KPI (/admin/driver-performance) and Beoordelingen (/admin/ratings).
const menuGroups = [
  { label: "Bedrijf", items: [
    { title: "Dashboard", path: "/admin", icon: LayoutDashboard, end: true },
    { title: "Financieel overzicht", path: "/dashboard", icon: Scale, end: false },
    { title: "BTW-overzicht", path: "/admin/vat-report", icon: FileSpreadsheet, end: false },
  ] },
  { label: "Activiteiten", items: ACTIVITIES.map((a) => ({ title: a.label, path: activityPath(a), icon: ACTIVITY_ICONS[a.id], end: false })) },
  { label: "Taxibeheer", items: [
    { title: "Ritten", path: "/admin/rides", icon: Car, end: false },
    { title: "Kalender", path: "/admin/calendar", icon: Calendar, end: false },
    { title: "Dagontvangsten", path: "/admin/daily-receipts", icon: Receipt, end: false },
    { title: "Omzet", path: "/admin/revenue", icon: Euro, end: false },
    { title: "Live Kaart", path: "/admin/live-map", icon: MapPin, end: false },
    { title: "Wagens", path: "/admin/vehicles", icon: Car, end: false },
    { title: "Beschikbaarheid", path: "/admin/availability", icon: Calendar, end: false },
    { title: "Prijzen", path: "/admin/pricing", icon: Euro, end: false },
  ] },
  { label: "Klanten", items: [
    { title: "Klanten", path: "/admin/customers", icon: UserCheck, end: false },
    { title: "Facturen", path: "/admin/invoices", icon: FileText, end: false },
  ] },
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
        {menuGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className={isCollapsed ? "sr-only" : ""}>
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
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
        ))}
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
