import { Navigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";

/**
 * GuestRoute — wraps any route that should only be accessible
 * when the user is NOT logged in (e.g. /login, /register).
 *
 * • While session is being restored → show nothing.
 * • Already logged in               → redirect away.
 * • Guest                           → render children.
 */
export default function GuestRoute({ children, redirectTo = "/" }) {
  const { currentUser, sessionLoading } = useMarketplace();

  if (sessionLoading) return null;
  if (currentUser)    return <Navigate to={redirectTo} replace />;

  return children;
}
