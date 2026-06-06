import { createContext, useContext, useEffect, useState } from "react";

// Admin keeps its own independent theme preference
// but inherits the global theme as its default
const AdminThemeContext = createContext(null);

const STORAGE_KEY = "admin-theme";

export function AdminThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {}
    // Default to dark for admin panel
    return "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-admin-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
    // Remove global theme attr when in admin to prevent conflicts
    return () => {
      root.removeAttribute("data-admin-theme");
    };
  }, [theme]);

  function toggleTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  return (
    <AdminThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme() {
  const ctx = useContext(AdminThemeContext);
  if (!ctx) throw new Error("useAdminTheme must be used inside AdminThemeProvider");
  return ctx;
}
