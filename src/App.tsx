import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { isCustomerApp, isDriverApp, getAppMode } from "@/config/appMode";
import Index from "./pages/Index";
import MobileBottomNav from "./components/layout/MobileBottomNav";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Chauffeur from "./pages/Chauffeur";
import NotFound from "./pages/NotFound";
import CookieConsent from "./components/layout/CookieConsent";

// Service Pages
import AirportTransfers from "./pages/services/AirportTransfers";
import PrivateChauffeur from "./pages/services/PrivateChauffeur";
import HorecaEvents from "./pages/services/HorecaEvents";
import MobileApp from "./pages/services/MobileApp";

// Company Pages
import About from "./pages/About";
import Jobs from "./pages/Jobs";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";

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

// Tracking Page
import TrackRide from "./pages/TrackRide";

// Business Pages
import BusinessLanding from "./pages/business/BusinessLanding";
import BusinessDashboard from "./pages/business/BusinessDashboard";
import BusinessBooking from "./pages/business/BusinessBooking";
import BusinessBookings from "./pages/business/BusinessBookings";
import BusinessInvoices from "./pages/business/BusinessInvoices";
import BusinessProfile from "./pages/business/BusinessProfile";
import BusinessSupport from "./pages/business/BusinessSupport";
import BusinessTeam from "./pages/business/BusinessTeam";
import BusinessPreferences from "./pages/business/BusinessPreferences";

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
import AdminLiveMap from "./pages/admin/AdminLiveMap";
import AdminInvoices from "./pages/admin/AdminInvoices";
import AdminDriverPerformance from "./pages/admin/AdminDriverPerformance";

const queryClient = new QueryClient();

const appMode = getAppMode();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Auth - always available */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Default route based on app mode */}
            {appMode === 'driver' ? (
              <Route path="/" element={<Navigate to="/chauffeur" replace />} />
            ) : (
              <Route path="/" element={<Index />} />
            )}

            {/* Customer routes */}
            {isCustomerApp() && (
              <>
                {/* Service Routes */}
                <Route path="/services/airport-transfers" element={<AirportTransfers />} />
                <Route path="/services/private-chauffeur" element={<PrivateChauffeur />} />
                <Route path="/services/horeca-events" element={<HorecaEvents />} />
                <Route path="/services/mobile-app" element={<MobileApp />} />

                {/* Company Routes */}
                <Route path="/about" element={<About />} />
                <Route path="/jobs" element={<Jobs />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<FAQ />} />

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

                {/* Tracking Page */}
                <Route
                  path="/track/:rideId"
                  element={
                    <ProtectedRoute>
                      <TrackRide />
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
                <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/calendar" element={<ProtectedRoute requiredRole="admin"><AdminCalendar /></ProtectedRoute>} />
                <Route path="/admin/availability" element={<ProtectedRoute requiredRole="admin"><AdminAvailability /></ProtectedRoute>} />
                <Route path="/admin/rides" element={<ProtectedRoute requiredRole="admin"><AdminRides /></ProtectedRoute>} />
                <Route path="/admin/live-map" element={<ProtectedRoute requiredRole="admin"><AdminLiveMap /></ProtectedRoute>} />
                <Route path="/admin/vehicles" element={<ProtectedRoute requiredRole="admin"><AdminVehicles /></ProtectedRoute>} />
                <Route path="/admin/drivers" element={<ProtectedRoute requiredRole="admin"><AdminDrivers /></ProtectedRoute>} />
                <Route path="/admin/customers" element={<ProtectedRoute requiredRole="admin"><AdminCustomers /></ProtectedRoute>} />
                <Route path="/admin/ratings" element={<ProtectedRoute requiredRole="admin"><AdminRatings /></ProtectedRoute>} />
                <Route path="/admin/daily-receipts" element={<ProtectedRoute requiredRole="admin"><AdminDailyReceipts /></ProtectedRoute>} />
                <Route path="/admin/revenue" element={<ProtectedRoute requiredRole="admin"><AdminRevenue /></ProtectedRoute>} />
                <Route path="/admin/pricing" element={<ProtectedRoute requiredRole="admin"><AdminPricing /></ProtectedRoute>} />
                <Route path="/admin/invoices" element={<ProtectedRoute requiredRole="admin"><AdminInvoices /></ProtectedRoute>} />
                <Route path="/admin/driver-performance" element={<ProtectedRoute requiredRole="admin"><AdminDriverPerformance /></ProtectedRoute>} />
                <Route path="/admin/settings" element={<ProtectedRoute requiredRole="admin"><AdminSettings /></ProtectedRoute>} />
              </>
            )}

            {/* Driver Route - available in driver and full mode */}
            {isDriverApp() && (
              <Route
                path="/chauffeur"
                element={
                  <ProtectedRoute requiredRole="driver">
                    <Chauffeur />
                  </ProtectedRoute>
                }
              />
            )}

            {/* Business Landing (public) */}
            {isCustomerApp() && (
              <Route path="/business/landing" element={<BusinessLanding />} />
            )}

            {/* Business Routes (Protected - business accounts only) */}
            {isCustomerApp() && (
              <>
                <Route path="/business" element={<ProtectedRoute requiredRole="business"><BusinessDashboard /></ProtectedRoute>} />
                <Route path="/business/book" element={<ProtectedRoute requiredRole="business"><BusinessBooking /></ProtectedRoute>} />
                <Route path="/business/bookings" element={<ProtectedRoute requiredRole="business"><BusinessBookings /></ProtectedRoute>} />
                <Route path="/business/invoices" element={<ProtectedRoute requiredRole="business_rider"><BusinessInvoices /></ProtectedRoute>} />
                <Route path="/business/profile" element={<ProtectedRoute requiredRole="business_rider"><BusinessProfile /></ProtectedRoute>} />
                <Route path="/business/team" element={<ProtectedRoute requiredRole="business_rider"><BusinessTeam /></ProtectedRoute>} />
                <Route path="/business/preferences" element={<ProtectedRoute requiredRole="business"><BusinessPreferences /></ProtectedRoute>} />
                <Route path="/business/support" element={<ProtectedRoute requiredRole="business"><BusinessSupport /></ProtectedRoute>} />
              </>
            )}

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          {isCustomerApp() && <MobileBottomNav />}
          <CookieConsent />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
