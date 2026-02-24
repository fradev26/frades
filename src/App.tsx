import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { isCustomerApp, isDriverApp, getAppMode } from "@/config/appMode";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Loader2 } from "lucide-react";

// Eagerly loaded (always needed)
import MobileBottomNav from "./components/layout/MobileBottomNav";
import CookieConsent from "./components/layout/CookieConsent";

// Lazy loaded pages
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Chauffeur = lazy(() => import("./pages/Chauffeur"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Service Pages
const AirportTransfers = lazy(() => import("./pages/services/AirportTransfers"));
const PrivateChauffeur = lazy(() => import("./pages/services/PrivateChauffeur"));
const HorecaEvents = lazy(() => import("./pages/services/HorecaEvents"));
const MobileApp = lazy(() => import("./pages/services/MobileApp"));

// Company Pages
const About = lazy(() => import("./pages/About"));
const Jobs = lazy(() => import("./pages/Jobs"));
const Contact = lazy(() => import("./pages/Contact"));
const FAQ = lazy(() => import("./pages/FAQ"));

// Legal Pages
const Terms = lazy(() => import("./pages/Terms"));
const Cookies = lazy(() => import("./pages/Cookies"));
const Privacy = lazy(() => import("./pages/Privacy"));

// Portal Pages
const Wallet = lazy(() => import("./pages/portal/Wallet"));
const Activity = lazy(() => import("./pages/portal/Activity"));
const Account = lazy(() => import("./pages/portal/Account"));
const Preferences = lazy(() => import("./pages/portal/Preferences"));

// Public Ride Management
const ManageRide = lazy(() => import("./pages/ManageRide"));
const RatePage = lazy(() => import("./pages/RatePage"));
const TrackRide = lazy(() => import("./pages/TrackRide"));

// Business Pages
const BusinessLanding = lazy(() => import("./pages/business/BusinessLanding"));
const BusinessDashboard = lazy(() => import("./pages/business/BusinessDashboard"));
const BusinessBooking = lazy(() => import("./pages/business/BusinessBooking"));
const BusinessBookings = lazy(() => import("./pages/business/BusinessBookings"));
const BusinessInvoices = lazy(() => import("./pages/business/BusinessInvoices"));
const BusinessProfile = lazy(() => import("./pages/business/BusinessProfile"));
const BusinessTeam = lazy(() => import("./pages/business/BusinessTeam"));
const BusinessPreferences = lazy(() => import("./pages/business/BusinessPreferences"));

// Admin Pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCalendar = lazy(() => import("./pages/admin/AdminCalendar"));
const AdminAvailability = lazy(() => import("./pages/admin/AdminAvailability"));
const AdminRides = lazy(() => import("./pages/admin/AdminRides"));
const AdminVehicles = lazy(() => import("./pages/admin/AdminVehicles"));
const AdminDrivers = lazy(() => import("./pages/admin/AdminDrivers"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminRatings = lazy(() => import("./pages/admin/AdminRatings"));
const AdminDailyReceipts = lazy(() => import("./pages/admin/AdminDailyReceipts"));
const AdminRevenue = lazy(() => import("./pages/admin/AdminRevenue"));
const AdminPricing = lazy(() => import("./pages/admin/AdminPricing"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminLiveMap = lazy(() => import("./pages/admin/AdminLiveMap"));
const AdminInvoices = lazy(() => import("./pages/admin/AdminInvoices"));
const AdminDriverPerformance = lazy(() => import("./pages/admin/AdminDriverPerformance"));

const queryClient = new QueryClient();

const appMode = getAppMode();

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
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
                    <Route path="/portal/wallet" element={<ProtectedRoute requiredRole="customer"><Wallet /></ProtectedRoute>} />
                    <Route path="/portal/activity" element={<ProtectedRoute requiredRole="customer"><Activity /></ProtectedRoute>} />
                    <Route path="/portal/account" element={<ProtectedRoute requiredRole="customer"><Account /></ProtectedRoute>} />
                    <Route path="/portal/preferences" element={<ProtectedRoute requiredRole="customer"><Preferences /></ProtectedRoute>} />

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
                  </>
                )}

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            {isCustomerApp() && <MobileBottomNav />}
            <CookieConsent />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
