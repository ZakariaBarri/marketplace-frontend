/**
 * Admin API — all calls go through the shared api/client.js
 * so Bearer token, timeout, retry, and deduplication are handled automatically.
 */
import api, { rawGet } from "../../api/client.js";

/* ── Dashboard ─────────────────────────────────────────────────────────── */
export const getDashboard = () => api.get("/admin/dashboard");

/* ── Users ─────────────────────────────────────────────────────────────── */
export const getUsers    = (page = 1) => rawGet(`/admin/users?page=${page}`);
export const getUserById = (id)       => api.get(`/admin/users/${id}`);
export const deleteUser  = (id)       => api.delete(`/admin/users/${id}`);

/* ── Products ──────────────────────────────────────────────────────────── */
// rawGet returns the full paginated body: { data[], meta{}, links{} }
export const getProducts    = (page = 1) => rawGet(`/admin/products?page=${page}`);
export const getProductById = (id)       => api.get(`/admin/products/${id}`);
export const deleteProduct  = (id)       => api.delete(`/admin/products/${id}`);

/* ── Categories ────────────────────────────────────────────────────────── */
export const getCategories   = (page = 1)    => rawGet(`/admin/categories?page=${page}`);
export const getCategoryById = (id)          => api.get(`/admin/categories/${id}`);
export const createCategory  = (payload)     => api.post("/admin/categories", payload);
export const updateCategory  = (id, payload) => api.put(`/admin/categories/${id}`, payload);
export const deleteCategory  = (id)          => api.delete(`/admin/categories/${id}`);
