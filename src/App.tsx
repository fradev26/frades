import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Chauffeur from "./pages/Chauffeur";
import Admin from "./pages/Admin";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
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
            
            {/* Protected Routes */}
            <Route
              path="/chauffeur"
              element={
                <ProtectedRoute requiredRole="driver">
                  <Chauffeur />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Admin />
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
