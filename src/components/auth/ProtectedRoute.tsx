import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: "admin" | "driver" | "customer" | "business";
  redirectTo?: string;
}

const ProtectedRoute = ({ 
  children, 
  requiredRole, 
  redirectTo = "/auth" 
}: ProtectedRouteProps) => {
  const navigate = useNavigate();
  const { user, isLoading, isAdmin, isDriver, isCustomer, isBusinessAccount } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      navigate(redirectTo);
      return;
    }

    // Check role requirements
    if (requiredRole) {
      let hasAccess = false;
      
      switch (requiredRole) {
        case "admin":
          hasAccess = isAdmin;
          break;
        case "driver":
          hasAccess = isDriver || isAdmin;
          break;
        case "customer":
          hasAccess = isCustomer || isAdmin;
          break;
        case "business":
          hasAccess = (isCustomer && isBusinessAccount) || isAdmin;
          break;
      }

      if (!hasAccess) {
        navigate("/");
      }
    }
  }, [user, isLoading, isAdmin, isDriver, isCustomer, isBusinessAccount, requiredRole, navigate, redirectTo]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Laden...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
