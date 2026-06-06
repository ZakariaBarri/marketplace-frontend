import { useState, useEffect, useCallback } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar         from "./components/Navbar/Navbar";
import Hero           from "./components/Hero/Hero";
import Feed           from "./components/Feed/Feed";
import SellModal      from "./components/SellModal/SellModal";
import FAB            from "./components/ui/FAB";
import AuthModal      from "./components/AuthModal/AuthModal";
import ProtectedRoute from "./components/ui/ProtectedRoute";
import Orders          from "./pages/Orders/Orders";
import Purchases       from "./pages/Orders/Purchases";
import Sales           from "./pages/Orders/Sales";
import Favorites       from "./pages/Favorites/Favorites";
import Profile         from "./pages/Profile/Profile";
import MyProducts      from "./pages/MyProducts/MyProducts";
import ProductDetails  from "./pages/ProductDetails/ProductDetails";
import Checkout        from "./pages/Checkout/Checkout";
import SearchResults   from "./pages/SearchResults/SearchResults";
import { useMarketplace } from "./context/MarketplaceContext";
import { useCategories }  from "./hooks/useCategories";

// Admin panel
import AdminRoute   from "./admin/components/AdminRoute";
import AdminLayout  from "./admin/layout/AdminLayout";
import Dashboard    from "./admin/pages/Dashboard/Dashboard";
import Users        from "./admin/pages/Users/Users";
import Products     from "./admin/pages/Products/Products";
import Categories   from "./admin/pages/Categories/Categories";

function HomePage({ onAuth }) {
  const [activeChip,       setActiveChip]       = useState(null);
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [heroSearch,       setHeroSearch]       = useState("");
  const { categories } = useCategories();

  function handleChipSelect(chipName) {
    setActiveChip(chipName);
    if (chipName) {
      setHeroSearch("");
      const match = categories.find((c) => c.name === chipName);
      setActiveCategoryId(match?.id ?? null);
    } else {
      setActiveCategoryId(null);
    }
  }

  function handleHeroSearch(value) {
    setHeroSearch(value);
    if (value) {
      setActiveChip(null);
      setActiveCategoryId(null);
    }
  }

  return (
    <main>
      <Hero
        onChipSelect={handleChipSelect}
        activeChip={activeChip}
        searchValue={heroSearch}
        onSearchChange={handleHeroSearch}
      />
      <Feed
        onAuth={onAuth}
        search={heroSearch}
        categoryId={activeCategoryId}
      />
    </main>
  );
}

function App() {
  const { requireAuth, currentUser } = useMarketplace();
  const location = useLocation();

  const [sellOpen, setSellOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const openAuth  = useCallback(() => setAuthOpen(true),  []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const openSell  = useCallback(() => {
    if (!requireAuth()) { setAuthOpen(true); return; }
    setSellOpen(true);
  }, [requireAuth]);
  const closeSell = useCallback(() => setSellOpen(false), []);

  useEffect(() => { if (!currentUser) setSellOpen(false); }, [currentUser]);
  useEffect(() => {
    document.body.style.overflow = (sellOpen || authOpen) ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sellOpen, authOpen]);

  const isAdminRoute = location.pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <Routes>
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index           element={<Dashboard />} />
          <Route path="users"      element={<Users />} />
          <Route path="products"   element={<Products />} />
          <Route path="categories" element={<Categories />} />
        </Route>
        <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
      </Routes>
    );
  }

  return (
    <>
      <h2 className="visually-hidden">Thrift — Marché de mode de seconde main</h2>
      <Navbar onSell={openSell} onAuth={openAuth} />
      <Routes>
        <Route path="/"       element={<HomePage onAuth={openAuth} />} />
        <Route path="/recherche" element={<SearchResults onAuth={openAuth} />} />
        <Route path="/produit/:id" element={<ProductDetails onAuth={openAuth} />} />
        <Route path="/mes-produits" element={
          <ProtectedRoute><MyProducts onSell={openSell} /></ProtectedRoute>
        } />
        <Route path="/commandes" element={
          <ProtectedRoute><Purchases /></ProtectedRoute>
        } />
        <Route path="/commandes-recues" element={
          <ProtectedRoute><Sales /></ProtectedRoute>
        } />
        <Route path="/favoris" element={
          <ProtectedRoute><Favorites /></ProtectedRoute>
        } />
        <Route path="/profil" element={
          <ProtectedRoute><Profile onSell={openSell} /></ProtectedRoute>
        } />
        <Route path="/demande-achat/:productId" element={
          <ProtectedRoute><Checkout /></ProtectedRoute>
        } />
      </Routes>
      <FAB onClick={openSell} />
      <SellModal open={sellOpen} onClose={closeSell} />
      <AuthModal open={authOpen} onClose={closeAuth} />
    </>
  );
}

export default App;
