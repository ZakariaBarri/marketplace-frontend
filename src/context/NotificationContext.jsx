import { createContext, useContext, useEffect } from "react";
import { useNotifications }                     from "../hooks/useNotifications";
import { useMarketplace }                       from "./MarketplaceContext";
import { destroyEchoInstance }                  from "../services/echoService";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { currentUser, sessionLoading } = useMarketplace();

  const notifications = useNotifications(currentUser, sessionLoading);

  // Destroy Echo singleton on logout
  useEffect(() => {
    if (!currentUser) {
      destroyEchoInstance();
    }
  }, [currentUser]);

  return (
    <NotificationContext.Provider value={notifications}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotificationContext must be used inside NotificationProvider");
  return ctx;
}
