import { AppUpdater } from "@/components/AppUpdater";
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { isCustomerApp, isDriverApp, isBusinessApp, getAppMode } from "@/config/appMode";
import KioskHostRedirect, { getKioskRedirect, isDashboardHost } from "@/components/KioskHostRedirect";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Loader2 } from "lucide-react";

// Eagerly loaded (always needed)
import CookieConsent from "./components/layout/CookieConsent";

// Self-service kiosk (public, standalone)
const SelfService = lazy(() => import("./pages/SelfService"));
const Restaurant = lazy(() => import("./pages/Restaurant"));

// Auth - always needed
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Driver page - needed in driver and full mode
const Chauffeur = lazy(() => import("./pages/Chauffeur"));

// Customer-only lazy imports (only declared when needed)
const customerPages = isCustomerApp() ? {
  Index: lazy(() => import("./pages/Index")),
  MobileBottomNav: lazy(() => import("./components/layout/MobileBottomNav")),
  // SEO Landing Pages
  TaxiGent: lazy(() => import("./pages/TaxiGent")),
  LuchthavenvervoerZaventem: lazy(() => import("./pages/LuchthavenvervoerZaventem")),
  TaxiCharleroiAirport: lazy(() => import("./pages/TaxiCharleroiAirport")),
  TaxiReserveren: lazy(() => import("./pages/TaxiReserveren")),
  // Service Pages
  AirportTransfers: lazy(() => import("./pages/services/AirportTransfers")),
  PrivateChauffeur: lazy(() => import("./pages/services/PrivateChauffeur")),
  HorecaEvents: lazy(() => import("./pages/services/HorecaEvents")),
  MobileApp: lazy(() => import("./pages/services/MobileApp")),
  // Company Pages
  About: lazy(() => import("./pages/About")),
  Jobs: lazy(() => import("./pages/Jobs")),
  Contact: lazy(() => import("./pages/Contact")),
  FAQ: lazy(() => import("./pages/FAQ")),
  // Legal Pages
  Terms: lazy(() => import("./pages/Terms")),
  Cookies: lazy(() => import("./pages/Cookies")),
  Privacy: lazy(() => import("./pages/Privacy")),
  // Portal Pages
  Wallet: lazy(() => import("./pages/portal/Wallet")),
  Activity: lazy(() => import("./pages/portal/Activity")),
  Account: lazy(() => import("./pages/portal/Account")),
  Preferences: lazy(() => import("./pages/portal/Preferences")),
  // Public Ride Management
  ManageRide: lazy(() => import("./pages/ManageRide")),
  RatePage: lazy(() => import("./pages/RatePage")),
  TrackRide: lazy(() => import("./pages/TrackRide")),
  // Admin Pages
  AdminDashboard: lazy(() => import("./pages/admin/AdminDashboard")),
  AdminCalendar: lazy(() => import("./pages/admin/AdminCalendar")),
  AdminAvailability: lazy(() => import("./pages/admin/AdminAvailability")),
  AdminRides: lazy(() => import("./pages/admin/AdminRides")),
  AdminVehicles: lazy(() => import("./pages/admin/AdminVehicles")),
  AdminDrivers: lazy(() => import("./pages/admin/AdminDrivers")),
  AdminCustomers: lazy(() => import("./pages/admin/AdminCustomers")),
  AdminRatings: lazy(() => import("./pages/admin/AdminRatings")),
  AdminDailyReceipts: lazy(() => import("./pages/admin/AdminDailyReceipts")),
  AdminRevenue: lazy(() => import("./pages/admin/AdminRevenue")),
  AdminPricing: lazy(() => import("./pages/admin/AdminPricing")),
  AdminSettings: lazy(() => import("./pages/admin/AdminSettings")),
  AdminLiveMap: lazy(() => import("./pages/admin/AdminLiveMap")),
  AdminInvoices: lazy(() => import("./pages/admin/AdminInvoices")),
  AdminVatReport: lazy(() => import("./pages/admin/AdminVatReport")),
  AdminDriverPerformance: lazy(() => import("./pages/admin/AdminDriverPerformance")),
  AdminActivity: lazy(() => import("./pages/admin/AdminActivity")),
  AdminFinance: lazy(() => import("./pages/admin/AdminFinance")),
} : null;

// Business-only lazy imports (only declared when needed)
const businessPages = isBusinessApp() ? {
  BusinessLanding: lazy(() => import("./pages/business/BusinessLanding")),
  BusinessDashboard: lazy(() => import("./pages/business/BusinessDashboard")),
  BusinessBooking: lazy(() => import("./pages/business/BusinessBooking")),
  BusinessBookings: lazy(() => import("./pages/business/BusinessBookings")),
  BusinessInvoices: lazy(() => import("./pages/business/BusinessInvoices")),
  BusinessProfile: lazy(() => import("./pages/business/BusinessProfile")),
  BusinessTeam: lazy(() => import("./pages/business/BusinessTeam")),
  BusinessPreferences: lazy(() => import("./pages/business/BusinessPreferences")),
  BusinessSupport: lazy(() => import("./pages/business/BusinessSupport")),
  // Legal pages needed in business mode too
  Terms: lazy(() => import("./pages/Terms")),
  Cookies: lazy(() => import("./pages/Cookies")),
  Privacy: lazy(() => import("./pages/Privacy")),
} : null;

// Data stays fresh for 30 s, so remounts and window focus don't refetch
// everything. Pages that need live data set their own refetchInterval;
// mutations invalidate the queries they change.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
    },
  },
});

const appMode = getAppMode();
const kioskRedirect = getKioskRedirect();

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

const CustomerRoutes = () => {
  if (!customerPages) return null;
  const P = customerPages;
  return (
    <>
      {/* SEO Landing Pages */}
      <Route path="/taxi-gent" element={<P.TaxiGent />} />
      <Route path="/luchthavenvervoer-zaventem" element={<P.LuchthavenvervoerZaventem />} />
      <Route path="/taxi-charleroi-airport" element={<P.TaxiCharleroiAirport />} />
      <Route path="/taxi-reserveren" element={<P.TaxiReserveren />} />

      {/* Service Routes */}
      <Route path="/services/airport-transfers" element={<P.AirportTransfers />} />
      <Route path="/services/private-chauffeur" element={<P.PrivateChauffeur />} />
      <Route path="/services/horeca-events" element={<P.HorecaEvents />} />
      <Route path="/services/mobile-app" element={<P.MobileApp />} />

      {/* Company Routes */}
      <Route path="/about" element={<P.About />} />
      <Route path="/jobs" element={<P.Jobs />} />
      <Route path="/contact" element={<P.Contact />} />
      <Route path="/faq" element={<P.FAQ />} />

      {/* Legal Routes */}
      <Route path="/terms" element={<P.Terms />} />
      <Route path="/cookies" element={<P.Cookies />} />
      <Route path="/privacy" element={<P.Privacy />} />

      {/* Public Ride Management */}
      <Route path="/manage/:token" element={<P.ManageRide />} />

      {/* Rating Page (Protected) */}
      <Route path="/rate/:rideId" element={<ProtectedRoute requiredRole="customer"><P.RatePage /></ProtectedRoute>} />

      {/* Tracking Page */}
      <Route path="/track/:rideId" element={<ProtectedRoute><P.TrackRide /></ProtectedRoute>} />

      {/* Portal Routes (Protected) */}
      <Route path="/portal/wallet" element={<ProtectedRoute requiredRole="customer"><P.Wallet /></ProtectedRoute>} />
      <Route path="/portal/activity" element={<ProtectedRoute requiredRole="customer"><P.Activity /></ProtectedRoute>} />
      <Route path="/portal/account" element={<ProtectedRoute requiredRole="customer"><P.Account /></ProtectedRoute>} />
      <Route path="/portal/preferences" element={<ProtectedRoute requiredRole="customer"><P.Preferences /></ProtectedRoute>} />

      {/* Admin Routes (Protected) */}
      <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><P.AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/calendar" element={<ProtectedRoute requiredRole="admin"><P.AdminCalendar /></ProtectedRoute>} />
      <Route path="/admin/availability" element={<ProtectedRoute requiredRole="admin"><P.AdminAvailability /></ProtectedRoute>} />
      <Route path="/admin/rides" element={<ProtectedRoute requiredRole="admin"><P.AdminRides /></ProtectedRoute>} />
      <Route path="/admin/live-map" element={<ProtectedRoute requiredRole="admin"><P.AdminLiveMap /></ProtectedRoute>} />
      <Route path="/admin/vehicles" element={<ProtectedRoute requiredRole="admin"><P.AdminVehicles /></ProtectedRoute>} />
      <Route path="/admin/drivers" element={<ProtectedRoute requiredRole="admin"><P.AdminDrivers /></ProtectedRoute>} />
      <Route path="/admin/customers" element={<ProtectedRoute requiredRole="admin"><P.AdminCustomers /></ProtectedRoute>} />
      <Route path="/admin/ratings" element={<ProtectedRoute requiredRole="admin"><P.AdminRatings /></ProtectedRoute>} />
      <Route path="/admin/daily-receipts" element={<ProtectedRoute requiredRole="admin"><P.AdminDailyReceipts /></ProtectedRoute>} />
      <Route path="/admin/revenue" element={<ProtectedRoute requiredRole="admin"><P.AdminRevenue /></ProtectedRoute>} />
      <Route path="/admin/pricing" element={<ProtectedRoute requiredRole="admin"><P.AdminPricing /></ProtectedRoute>} />
      <Route path="/admin/invoices" element={<ProtectedRoute requiredRole="admin"><P.AdminInvoices /></ProtectedRoute>} />
      <Route path="/admin/vat-report" element={<ProtectedRoute requiredRole="admin"><P.AdminVatReport /></ProtectedRoute>} />
      <Route path="/admin/driver-performance" element={<ProtectedRoute requiredRole="admin"><P.AdminDriverPerformance /></ProtectedRoute>} />
      <Route path="/admin/activiteiten/:slug" element={<ProtectedRoute requiredRole="admin"><P.AdminActivity /></ProtectedRoute>} />
      <Route path="/admin/profitability" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<ProtectedRoute requiredRole="admin"><P.AdminFinance /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute requiredRole="admin"><P.AdminSettings /></ProtectedRoute>} />
    </>
  );
};

const BusinessRoutes = () => {
  if (!businessPages) return null;
  const B = businessPages;
  return (
    <>
      {/* Business Landing (public) */}
      <Route path="/business/landing" element={<B.BusinessLanding />} />

      {/* Business Routes (Protected) */}
      <Route path="/business" element={<ProtectedRoute requiredRole="business"><B.BusinessDashboard /></ProtectedRoute>} />
      <Route path="/business/book" element={<ProtectedRoute requiredRole="business"><B.BusinessBooking /></ProtectedRoute>} />
      <Route path="/business/bookings" element={<ProtectedRoute requiredRole="business"><B.BusinessBookings /></ProtectedRoute>} />
      <Route path="/business/invoices" element={<ProtectedRoute requiredRole="business_rider"><B.BusinessInvoices /></ProtectedRoute>} />
      <Route path="/business/profile" element={<ProtectedRoute requiredRole="business_rider"><B.BusinessProfile /></ProtectedRoute>} />
      <Route path="/business/team" element={<ProtectedRoute requiredRole="business_rider"><B.BusinessTeam /></ProtectedRoute>} />
      <Route path="/business/preferences" element={<ProtectedRoute requiredRole="business"><B.BusinessPreferences /></ProtectedRoute>} />
      <Route path="/business/support" element={<ProtectedRoute requiredRole="business_rider"><B.BusinessSupport /></ProtectedRoute>} />

      {/* Legal pages in business-only mode */}
      {appMode === 'business' && (
        <>
          <Route path="/terms" element={<B.Terms />} />
          <Route path="/cookies" element={<B.Cookies />} />
          <Route path="/privacy" element={<B.Privacy />} />
        </>
      )}
    </>
  );
};

const getDefaultRoute = () => {
  if (kioskRedirect) return <KioskHostRedirect />;
  switch (appMode) {
    case 'driver': return <Navigate to="/chauffeur" replace />;
    case 'business': return <Navigate to="/business" replace />;
    case 'customer': return customerPages ? <customerPages.Index /> : <Navigate to="/auth" replace />;
    case 'full': return customerPages ? <customerPages.Index /> : <Navigate to="/auth" replace />;
    default: return <Navigate to="/auth" replace />;
  }
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppUpdater />
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Auth - always available */}
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Default route */}
                <Route path="/" element={getDefaultRoute()} />

                {/* Customer routes - only loaded in customer/full mode */}
                {CustomerRoutes()}

                {/* Business routes - only loaded in business/full mode */}
                {BusinessRoutes()}

                {/* Driver Route - available in driver and full mode */}
                {isDriverApp() && (
                  <Route
                    path="/chauffeur"
                    element={
                      <ProtectedRoute requiredRole="driver" redirectTo="/auth">
                        <Chauffeur />
                      </ProtectedRoute>
                    }
                  />
                )}

                {/* Self-service kiosk (public) */}
                <Route path="/selfservice" element={<SelfService />} />
                <Route path="/restaurant" element={<Restaurant />} />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            {customerPages && (
              <Suspense fallback={null}>
                <customerPages.MobileBottomNav />
              </Suspense>
            )}
            {isCustomerApp() && !isDashboardHost() && <CookieConsent />}
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
