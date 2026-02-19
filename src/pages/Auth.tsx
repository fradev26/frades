import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import AuthForm from "@/components/auth/AuthForm";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import fradesLogo from "@/assets/frades-logo.png";

const Auth = () => {
  const navigate = useNavigate();
  const { user, isLoading, isAdmin, isDriver } = useAuth();
  const [checkingProfile, setCheckingProfile] = useState(false);

  useEffect(() => {
    if (!isLoading && user && !checkingProfile) {
      setCheckingProfile(true);
      // Check if business account for redirect
      supabase
        .from("profiles")
        .select("is_business_account")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (isAdmin) {
            navigate("/admin");
          } else if (isDriver) {
            navigate("/chauffeur");
          } else if (data?.is_business_account) {
            navigate("/business");
          } else {
            navigate("/");
          }
          setCheckingProfile(false);
        });
    }
  }, [user, isLoading, isAdmin, isDriver, navigate, checkingProfile]);

  const handleSuccess = () => {
    // The useEffect will handle redirect once roles are loaded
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
      {/* Header */}
      <header className="py-6">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center">
            <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-12" /></Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <AuthForm onSuccess={handleSuccess} />
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-muted-foreground text-sm">
        <p>© 2026 FRADES. Alle rechten voorbehouden.</p>
      </footer>
    </div>
  );
};

export default Auth;
