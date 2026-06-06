/* ─────────────────────────────────────────────────────────────────────────────
   api/addresses.js — Address endpoints
   Every function returns the standard { data, error } shape from the client.

   GET  /api/me/addresses   → list all saved addresses for the current user
   POST /api/addresses      → create a new address
───────────────────────────────────────────────────────────────────────────── */

import { api } from "./client";

/** GET /api/me/addresses */
export const getMyAddresses = () => api.get("/me/addresses");

/** POST /api/addresses
 *  @param {object} payload — { label, city, address, contact_phone, ... }
 */
export const createAddress = (payload) => api.post("/addresses", payload);
