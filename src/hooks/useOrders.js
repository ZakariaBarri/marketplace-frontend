import { useState, useEffect, useCallback } from "react";
import { getBuyerOrders, getSellerOrders } from "../api/orders";

/* usePurchases — appelle uniquement /api/buyer/orders */
export function usePurchases(currentUser) {
  const [purchases, setPurchases] = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");

  const fetch = useCallback(async () => {
    if (!currentUser) { setPurchases([]); return; }
    setLoading(true);
    setError("");
    const { data, error: err } = await getBuyerOrders();
    if (err) setError(err);
    else if (Array.isArray(data)) setPurchases(data.map((o) => ({ ...o, _type: "purchase" })));
    setLoading(false);
  }, [currentUser]);

  useEffect(() => { fetch(); }, [fetch]);

  return { purchases, loading, error, refetch: fetch };
}

/* useSales — appelle uniquement /api/seller/orders */
export function useSales(currentUser) {
  const [sales,   setSales]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const fetch = useCallback(async () => {
    if (!currentUser) { setSales([]); return; }
    setLoading(true);
    setError("");
    const { data, error: err } = await getSellerOrders();
    if (err) setError(err);
    else if (Array.isArray(data)) setSales(data.map((o) => ({ ...o, _type: "sale" })));
    setLoading(false);
  }, [currentUser]);

  useEffect(() => { fetch(); }, [fetch]);

  return { sales, loading, error, refetch: fetch };
}

/* useOrders — garde les deux pour rétrocompatibilité */
export function useOrders(currentUser) {
  const { purchases, loading: lp, error: ep, refetch: rp } = usePurchases(currentUser);
  const { sales,     loading: ls, error: es, refetch: rs } = useSales(currentUser);

  const refetch = useCallback(() => { rp(); rs(); }, [rp, rs]);

  return {
    purchases, sales,
    loading: lp || ls,
    error:   ep || es,
    refetch,
  };
}
