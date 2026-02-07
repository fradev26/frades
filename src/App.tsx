import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import MobileBottomNav from "./components/layout/MobileBottomNav";
import Auth from "./pages/Auth";
import Chauffeur from "./pages/Chauffeur";
import DriverAvailability from "./pages/driver/DriverAvailability";
import DriverEarnings from "./pages/driver/DriverEarnings";
import DriverProfile from "./pages/driver/DriverProfile";
import NotFound from "./pages/NotFound";

// Service Pages
import AirportTransfers from "./pages/services/AirportTransfers";
import PrivateChauffeur from "./pages/services/PrivateChauffeur";
import HorecaEvents from "./pages/services/HorecaEvents";
import MobileApp from "./pages/services/MobileApp";

// Company Pages
import About from "./pages/About";
import Jobs from "./pages/Jobs";
import Contact from "./pages/Contact";

// Legal Pages
import Terms from "./pages/Terms";
import Cookies from "./pages/Cookies";
import Privacy from "./pages/Privacy";

// Portal Pages
import Wallet from "./pages/portal/Wallet";
import Activity from "./pages/portal/Activity";
import Account from "./pages/portal/Account";
import Preferences from "./pages/portal/Preferences";

// Public Ride Management
import ManageRide from "./pages/ManageRide";

// Rating Page
import RatePage from "./pages/RatePage";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCalendar from "./pages/admin/AdminCalendar";
import AdminAvailability from "./pages/admin/AdminAvailability";
import AdminRides from "./pages/admin/AdminRides";
import AdminVehicles from "./pages/admin/AdminVehicles";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminRatings from "./pages/admin/AdminRatings";
import AdminDailyReceipts from "./pages/admin/AdminDailyReceipts";
import AdminRevenue from "./pages/admin/AdminRevenue";
import AdminPricing from "./pages/admin/AdminPricing";
import AdminSettings from "./pages/admin/AdminSettings";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <MobileBottomNav />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            
            {/* Service Routes */}
            <Route path="/services/airport-transfers" element={<AirportTransfers />} />
            <Route path="/services/private-chauffeur" element={<PrivateChauffeur />} />
            <Route path="/services/horeca-events" element={<HorecaEvents />} />
            <Route path="/services/mobile-app" element={<MobileApp />} />
            
            {/* Company Routes */}
            <Route path="/about" element={<About />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/contact" element={<Contact />} />
            
            {/* Legal Routes */}
            <Route path="/terms" element={<Terms />} />
            <Route path="/cookies" element={<Cookies />} />
            <Route path="/privacy" element={<Privacy />} />
            
            {/* Public Ride Management */}
            <Route path="/manage/:token" element={<ManageRide />} />
            
            {/* Rating Page (Protected) */}
            <Route
              path="/rate/:rideId"
              element={
                <ProtectedRoute requiredRole="customer">
                  <RatePage />
                </ProtectedRoute>
              }
            />
            
            {/* Portal Routes (Protected) */}
            <Route
              path="/portal/wallet"
              element={
                <ProtectedRoute requiredRole="customer">
                  <Wallet />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/activity"
              element={
                <ProtectedRoute requiredRole="customer">
                  <Activity />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/account"
              element={
                <ProtectedRoute requiredRole="customer">
                  <Account />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/preferences"
              element={
                <ProtectedRoute requiredRole="customer">
                  <Preferences />
                </ProtectedRoute>
              }
            />
            
            {/* Admin Routes (Protected) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/calendar"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminCalendar />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/availability"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminAvailability />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rides"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminRides />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/vehicles"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminVehicles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/drivers"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDrivers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminCustomers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/ratings"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminRatings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/daily-receipts"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDailyReceipts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/revenue"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminRevenue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pricing"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminPricing />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminSettings />
                </ProtectedRoute>
              }
            />
            
            {/* Driver Routes (Protected) */}
            <Route
              path="/chauffeur"
              element={
                <ProtectedRoute requiredRole="driver">
                  <Chauffeur />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chauffeur/availability"
              element={
                <ProtectedRoute requiredRole="driver">
                  <DriverAvailability />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chauffeur/earnings"
              element={
                <ProtectedRoute requiredRole="driver">
                  <DriverEarnings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chauffeur/profile"
              element={
                <ProtectedRoute requiredRole="driver">
                  <DriverProfile />
                </ProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
