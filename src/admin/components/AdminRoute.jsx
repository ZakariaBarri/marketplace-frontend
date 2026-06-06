import { Navigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";

/**
 * AdminRoute — only allows users with role === "admin".
 * Redirects everyone else to the home page.
 */
export default function AdminRoute({ children }) {
  const { currentUser, sessionLoading } = useMarketplace();

  if (sessionLoading) return null;
  if (!currentUser)              return <Navigate to="/" replace />;
  if (currentUser.role !== "admin") return <Navigate to="/" replace />;

  return children;
}
