/* ─────────────────────────────────────────────────────────────────────────────
   api/products.js — Product CRUD operations (real Laravel API only)

   All functions require a valid Bearer token. If no token is present the
   caller receives a clear error instead of silently falling back to mock data.

   Read operations (GET /api/products, GET /api/products/:id) live in:
     services/productService.js  (handles pagination + caching)
───────────────────────────────────────────────────────────────────────────── */

import api, { getToken } from "./client.js";
import { mapProduct }    from "../utils/mapProduct.js";

/* ── Auth guard ───────────────────────────────────────────────────────────── */

function requireToken() {
  if (!getToken()) {
    return { data: null, error: "You must be logged in to do this.", fieldErrors: null };
  }
  return null; // null = no error, proceed
}

/* ── FormData builder helpers ─────────────────────────────────────────────── */

function appendIfDefined(fd, key, value) {
  if (value !== undefined && value !== null && value !== "") {
    fd.append(key, String(value));
  }
}

function buildProductFormData(payload, isUpdate = false) {
  const fd = new FormData();

  appendIfDefined(fd, "title",        payload.title);
  appendIfDefined(fd, "description",  payload.description);
  appendIfDefined(fd, "price",        payload.price);
  appendIfDefined(fd, "condition_id", payload.condition_id);
  appendIfDefined(fd, "category_id",  payload.category_id);
  appendIfDefined(fd, "size_id",      payload.size_id);

  // New image file uploads
  (payload.imageFiles ?? []).forEach((file, i) => {
    fd.append(`images[${i}]`, file, file.name);
  });

  if (isUpdate) {
    // Laravel requires _method override for FormData PATCH
    fd.append("_method", "PATCH");
    appendIfDefined(fd, "main_image_id", payload.main_image_id);
    (payload.delete_image_ids ?? []).forEach((imgId, i) => {
      fd.append(`delete_image_ids[${i}]`, String(imgId));
    });
  }

  return fd;
}

/* ─────────────────────────────────────────────────────────────────────────────
   createProduct — POST /api/products
   Sends product data + images as multipart/form-data.
───────────────────────────────────────────────────────────────────────────── */

export async function createProduct(payload) {
  const authError = requireToken();
  if (authError) return authError;

  const fd = buildProductFormData(payload);
  const { data, error, fieldErrors } = await api.postForm("/products", fd);

  if (error) return { data: null, error, fieldErrors: fieldErrors ?? null };

  return { data: mapProduct(data), error: null, fieldErrors: null };
}

/* ─────────────────────────────────────────────────────────────────────────────
   updateProduct — POST /api/products/:id  (with _method=PATCH override)
   Only sends fields that are explicitly set in the payload.
───────────────────────────────────────────────────────────────────────────── */

export async function updateProduct(id, payload) {
  const authError = requireToken();
  if (authError) return authError;

  const fd = buildProductFormData(payload, true);
  const { data, error, fieldErrors } = await api.postForm(`/products/${id}`, fd);

  if (error) return { data: null, error, fieldErrors: fieldErrors ?? null };

  return { data: mapProduct(data), error: null, fieldErrors: null };
}

/* ─────────────────────────────────────────────────────────────────────────────
   deleteProduct — DELETE /api/products/:id
───────────────────────────────────────────────────────────────────────────── */

export async function deleteProduct(id) {
  const authError = requireToken();
  if (authError) return authError;

  const { data, error } = await api.delete(`/products/${id}`);
  if (error) return { data: null, error };

  return { data: data ?? { id }, error: null };
}

/* ─────────────────────────────────────────────────────────────────────────────
   getMyProducts — GET /api/my-products
   Returns the authenticated user's own product listings.
───────────────────────────────────────────────────────────────────────────── */

export async function getMyProducts() {
  const authError = requireToken();
  if (authError) return authError;

  const { data, error } = await api.get("/my-products");
  if (error) return { data: null, error };

  const items = Array.isArray(data) ? data : [];
  return { data: items.map(mapProduct).filter(Boolean), error: null };
}
