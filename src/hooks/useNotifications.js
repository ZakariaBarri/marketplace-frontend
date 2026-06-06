import { useState, useEffect, useCallback } from "react";
import {
  fetchNotifications,
  markOneRead  as apiMarkOneRead,
  markAllRead as apiMarkAllRead,
} from "../api/notifications";
import { createEchoInstance, destroyEchoInstance } from "../services/echoService";

const INITIAL_STATE = {
  items:       [],
  unreadCount: 0,
  meta:        { current_page: 1, last_page: 1, total: 0, per_page: 10 },
  loading:     false,
  loadingMore: false,
  error:       null,
};

function normalizeNotification(n) {
  return {
    id:         n.id,
    type:       n.type       ?? "order_created",
    message:    n.message    ?? "Vous avez une nouvelle commande",
    order_id:   n.order_id   ?? null,
    buyer:      n.buyer      ?? null,
    is_read:    n.is_read    ?? false,
    read_at:    n.read_at    ?? null,
    created_at: n.created_at ?? new Date().toISOString(),
    time_ago:   n.time_ago   ?? "À l'instant",
  };
}

function normalizeEchoPayload(payload) {
  return normalizeNotification({
    ...payload,
    id:      payload.id ?? `rt-${Date.now()}`,
    is_read: false,
    read_at: null,
  });
}

export function useNotifications(currentUser, sessionLoading) {
  const [state, setState] = useState(INITIAL_STATE);

  /* ── Fetch page 1 ───────────────────────────────────────────────── */
  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const { data, error } = await fetchNotifications(1);
    if (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
      return;
    }
    const items = (data.notifications ?? []).map(normalizeNotification);
    setState({
      items,
      unreadCount: data.unread_count ?? 0,
      meta:        data.meta         ?? INITIAL_STATE.meta,
      loading: false, loadingMore: false, error: null,
    });
  }, []);

  /* ── Load next page ─────────────────────────────────────────────── */
  const loadMore = useCallback(async () => {
    let nextPage;
    setState((prev) => {
      if (prev.loadingMore || prev.meta.current_page >= prev.meta.last_page) return prev;
      nextPage = prev.meta.current_page + 1;
      return { ...prev, loadingMore: true };
    });
    if (!nextPage) return;
    const { data, error } = await fetchNotifications(nextPage);
    if (error || !data) { setState((prev) => ({ ...prev, loadingMore: false })); return; }
    const fresh = (data.notifications ?? []).map(normalizeNotification);
    setState((prev) => {
      const ids = new Set(prev.items.map((n) => n.id));
      return {
        ...prev,
        items:       [...prev.items, ...fresh.filter((n) => !ids.has(n.id))],
        meta:        data.meta ?? prev.meta,
        loadingMore: false,
      };
    });
  }, []);

  /* ── Mark one read ──────────────────────────────────────────────── */
  const markRead = useCallback((id) => {
    setState((prev) => {
      const item = prev.items.find((n) => n.id === id);
      if (!item || item.is_read) return prev;
      return {
        ...prev,
        items:       prev.items.map((n) => n.id === id ? { ...n, is_read: true } : n),
        unreadCount: Math.max(0, prev.unreadCount - 1),
      };
    });
    apiMarkOneRead(id).catch(() => {
      setState((prev) => ({
        ...prev,
        items:       prev.items.map((n) => n.id === id ? { ...n, is_read: false } : n),
        unreadCount: prev.unreadCount + 1,
      }));
    });
  }, []);

  /* ── Mark all read ──────────────────────────────────────────────── */
  const markAllAsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items:       prev.items.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
    apiMarkAllRead().catch(() => load());
  }, [load]);

  /* ── Fetch on login ─────────────────────────────────────────────── */
  useEffect(() => {
    if (sessionLoading) return;
    if (currentUser) { load(); }
    else { setState(INITIAL_STATE); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, sessionLoading]);

  /* ── Echo realtime ──────────────────────────────────────────────── */
  useEffect(() => {
    if (sessionLoading || !currentUser) return;

    // Singleton — createEchoInstance returns same instance if already created
    const echo = createEchoInstance();

    const channel = echo.private(`orders.${currentUser.id}`);

    channel.listen(".notification", (payload) => {
      console.log("[Echo] 📨 New notification received:", payload);
      const incoming = normalizeEchoPayload(payload);
      setState((prev) => {
        if (prev.items.some((n) => n.id === incoming.id)) return prev;
        return {
          ...prev,
          items:       [incoming, ...prev.items],
          unreadCount: prev.unreadCount + 1,
        };
      });
    });

    // Subscription success/error logs
    channel.subscribed(() => {
      console.log(`[Echo] ✅ Subscribed to orders.${currentUser.id}`);
    });

    channel.error((err) => {
      console.error(`[Echo] ❌ Subscription error:`, err);
    });

    return () => {
      echo.leave(`orders.${currentUser.id}`);
    };
  }, [currentUser?.id, sessionLoading]);

  return {
    ...state,
    load,
    loadMore,
    markRead,
    markAllAsRead,
    hasMore: state.meta.current_page < state.meta.last_page,
  };
}
