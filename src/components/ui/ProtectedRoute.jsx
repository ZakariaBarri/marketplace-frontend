import { Navigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";

/**
 * ProtectedRoute — wraps any route that requires authentication.
 *
 * • While session is being restored → show nothing (avoids flash).
 * • Not logged in                   → redirect to home.
 * • Logged in                       → render children.
 */
export default function ProtectedRoute({ children, redirectTo = "/" }) {
  const { currentUser, sessionLoading } = useMarketplace();

  if (sessionLoading) return null;
  if (!currentUser)   return <Navigate to={redirectTo} replace />;

  return children;
}
