/* ─────────────────────────────────────────────────────────────────────────────
   api/profile.js — /api/profile endpoints
   All methods return { data, error } — same contract as the rest of the API.
───────────────────────────────────────────────────────────────────────────── */

import api from "./client.js";

/** GET /api/profile — returns { id, name, email, phone, created_at } */
export const getProfile = () => api.get("/profile");

/** PUT /api/profile — body: { name, phone? } — returns updated profile */
export const updateProfile = (payload) => api.put("/profile", payload);

/** POST /api/profile/password — body: { current_password, new_password, new_password_confirmation } */
export const changePassword = (payload) => api.post("/profile/password", payload);

/** GET /api/profile/stats — returns { total_sales, total_purchases, ratings: { seller, buyer } } */
export const getProfileStats = () => api.get("/profile/stats");
