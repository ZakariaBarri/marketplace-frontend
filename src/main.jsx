import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MarketplaceProvider } from "./context/MarketplaceContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ThemeProvider } from "./context/ThemeContext";
import "./styles/globals.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}>
      <ThemeProvider>
        <MarketplaceProvider>
          <NotificationProvider>
            <App />
          </NotificationProvider>
        </MarketplaceProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
