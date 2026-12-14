import { Navigate } from "react-router-dom";

const HOSTNAME_ROUTES: Record<string, string> = {
  "kiosk.frades.be": "/selfservice",
  "tafel.frades.be": "/restaurant",
  "admin.frades.be": "/dashboard",
};

/** admin.frades.be serves the compact owners' dashboard instead of the public site. */
export const isDashboardHost = () => window.location.hostname === "admin.frades.be";

/**
 * Redirects the root path to the correct kiosk page based on hostname.
 * Returns null if hostname doesn't match any kiosk domain.
 */
export const getKioskRedirect = (): string | null => {
  return HOSTNAME_ROUTES[window.location.hostname] ?? null;
};

const KioskHostRedirect = () => {
  const target = getKioskRedirect();
  if (target) return <Navigate to={target} replace />;
  return null;
};

export default KioskHostRedirect;
