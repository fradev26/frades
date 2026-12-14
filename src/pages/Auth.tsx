import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import AuthForm from "@/components/auth/AuthForm";
import { useAuth } from "@/hooks/useAuth";
import { getAppMode } from "@/config/appMode";
import { isDashboardHost } from "@/components/KioskHostRedirect";
import fradesLogo from "@/assets/frades-logo.png";

const Auth = () => {
  const navigate = useNavigate();
  const { user, isLoading, isAdmin, isDriver, isBusinessAccount, isBusinessRider } = useAuth();
  const appMode = getAppMode();

  useEffect(() => {
    if (isLoading || !user) return;

    // Mode-aware redirects
    if (appMode === 'driver') {
      navigate("/chauffeur");
    } else if (appMode === 'business') {
      navigate("/business");
    } else if (isAdmin && isDashboardHost()) {
      navigate("/dashboard");
    } else if (isAdmin) {
      navigate("/admin");
    } else if (isDriver) {
      navigate("/chauffeur");
    } else if (isBusinessAccount || isBusinessRider) {
      navigate("/business");
    } else {
      navigate("/");
    }
  }, [user, isLoading, isAdmin, isDriver, isBusinessAccount, isBusinessRider, navigate, appMode]);

  const handleSuccess = () => {
    // The useEffect will handle redirect once roles/profile are loaded
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Laden...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="py-6 pt-safe">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center">
            <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-12" /></Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <AuthForm onSuccess={handleSuccess} />
        </div>
      </main>

      <footer className="py-6 text-center text-muted-foreground text-sm pb-safe">
        <p>© 2026 Frades Chauffeurs Service. Alle rechten voorbehouden.</p>
      </footer>
    </div>
  );
};

export default Auth;
