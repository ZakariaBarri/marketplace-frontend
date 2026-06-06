/* ─────────────────────────────────────────────────────────────────────────────
   api/notifications.js

   Backend envelope:
   { "success": true, "data": { "notifications": [...], "unread_count": N, "meta": {} } }

───────────────────────────────────────────────────────────────────────────── */

import { api } from "./client";

/**
 * GET /notifications?page=N
 */
export async function fetchNotifications(page = 1) {
  return api.get(`/notifications?page=${page}`);
}

/**
 * POST /notifications/{id}/read
 */
export async function markOneRead(id) {
  return api.post(`/notifications/${id}/read`, {});
}

/**
 * POST /notifications/read-all
 */
export async function markAllRead() {
  return api.post("/notifications/read-all", {});
}
