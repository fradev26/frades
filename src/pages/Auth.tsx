import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Car } from "lucide-react";
import AuthForm from "@/components/auth/AuthForm";
import { useAuth } from "@/hooks/useAuth";

const Auth = () => {
  const navigate = useNavigate();
  const { user, isLoading, isAdmin, isDriver } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      // Redirect based on role
      if (isAdmin) {
        navigate("/admin");
      } else if (isDriver) {
        navigate("/chauffeur");
      } else {
        navigate("/");
      }
    }
  }, [user, isLoading, isAdmin, isDriver, navigate]);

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
          <div className="flex items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center shadow-[0_0_20px_hsl(var(--primary)/0.4)]">
              <Car className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground">
              Taxi<span className="text-primary">Flow</span>
            </span>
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
        <p>© 2024 TaxiFlow. Alle rechten voorbehouden.</p>
      </footer>
    </div>
  );
};

export default Auth;
