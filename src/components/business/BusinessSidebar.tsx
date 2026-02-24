import { NavLink } from "@/components/NavLink";
import { Link, useNavigate } from "react-router-dom";
import { 
  Plus, CalendarCheck, Plane, FileText, Building2, Headphones,
  PanelLeftClose, PanelLeft, Users, Heart, LogOut
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import fradesLogo from "@/assets/frades-logo.png";

interface BusinessSidebarProps {
  companyName?: string;
}

export function BusinessSidebar({ companyName }: BusinessSidebarProps) {
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { isBusinessRider, signOut } = useAuth();
  const { t } = useTranslation('business');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  const managerMenuItems = [
    { title: t('sidebar.newRide'), path: "/business/book", icon: Plus, end: false },
    { title: t('sidebar.myBookings'), path: "/business/bookings", icon: CalendarCheck },
    { title: t('sidebar.airportService'), path: "/business/book?type=airport", icon: Plane },
    { title: t('sidebar.teamMembers'), path: "/business/team", icon: Users },
    { title: t('sidebar.invoicing'), path: "/business/invoices", icon: FileText },
    { title: t('sidebar.preferences'), path: "/business/preferences", icon: Heart },
    { title: t('sidebar.companyProfile'), path: "/business/profile", icon: Building2 },
  ];

  const riderMenuItems = [
    { title: t('sidebar.newRide'), path: "/business/book", icon: Plus, end: false },
    { title: t('sidebar.myBookings'), path: "/business/bookings", icon: CalendarCheck },
    { title: t('sidebar.airportService'), path: "/business/book?type=airport", icon: Plane },
    { title: t('sidebar.preferences'), path: "/business/preferences", icon: Heart },
  ];

  const menuItems = isBusinessRider ? riderMenuItems : managerMenuItems;

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="border-b border-border p-4">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <Link to="/business">
              <img src={fradesLogo} alt="FRADES" className="h-8 w-auto" />
            </Link>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleSidebar}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            {isCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>
        {!isCollapsed && companyName && (
          <p className="text-xs text-muted-foreground mt-2 truncate">{companyName}</p>
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink 
                      to={item.path} 
                      end={item.end}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors hover:bg-secondary text-sm"
                      activeClassName="bg-primary/10 text-primary font-medium"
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
            <SidebarMenuButton asChild tooltip={t('sidebar.support')}>
              <NavLink 
                to="/business/support" 
                className="flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors hover:bg-secondary text-sm"
                activeClassName="bg-primary/10 text-primary font-medium"
              >
                <Headphones className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span>{t('sidebar.support')}</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={t('sidebar.logout', 'Uitloggen')} onClick={handleLogout}>
              <LogOut className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>{t('sidebar.logout', 'Uitloggen')}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
