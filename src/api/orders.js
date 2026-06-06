/* ─────────────────────────────────────────────────────────────────────────────
   API — Orders
   Real Laravel backend endpoints.

   Buyer  → GET /api/buyer/orders
   Seller → GET /api/seller/orders
   Create → POST /api/orders  (used by useCheckout)
───────────────────────────────────────────────────────────────────────────── */

import { api } from "./client";

/* ── Buyer ──────────────────────────────────────────────────────────────── */

/** GET /api/buyer/orders — all orders where the current user is the buyer */
export const getBuyerOrders = () => api.get("/buyer/orders");

/** POST /api/orders — place a new order
 *  @param {{ product_id: number, addresse_id: number }} payload
 */
export const createOrder = (payload) => api.post("/orders", payload);

/** POST /api/orders/:id/cancel — cancel an order (buyer only) */
export const cancelOrder = (orderId) => api.post(`/orders/${orderId}/cancel`, {});

/* ── Seller ─────────────────────────────────────────────────────────────── */

/** GET /api/seller/orders — all orders where the current user is the seller */
export const getSellerOrders = () => api.get("/seller/orders");

/** POST /api/orders/:id/accept — seller accepts a pending order */
export const acceptOrder = (orderId) => api.post(`/orders/${orderId}/accept`, {});

/** POST /api/orders/:id/reject — seller rejects a pending order */
export const rejectOrder = (orderId) => api.post(`/orders/${orderId}/reject`, {});

/** POST /api/orders/:id/ship — seller marks order as shipped */
export const shipOrder = (orderId) => api.post(`/orders/${orderId}/ship`, {});

/** POST /api/orders/:id/deliver — seller marks order as delivered */
export const deliverOrder = (orderId) => api.post(`/orders/${orderId}/deliver`, {});

/** POST /api/orders/:id/failed-delivery — seller reports a failed delivery */
export const failedDeliveryOrder = (orderId) => api.post(`/orders/${orderId}/failed-delivery`, {});

/* ── Reviews ────────────────────────────────────────────────────────────── */

/** POST /api/reviews — submit a review for a delivered order
 *  @param {{ order_id: number, rating: number, comment?: string }} payload
 */
export const submitReview = (payload) => api.post("/reviews", payload);
