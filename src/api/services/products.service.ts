import { apiFetch } from "../client";
import type { Product, ProductInput, ProductListParams, ProductListResponse } from "../types";

export const productsService = {
	list: (params: ProductListParams = {}, signal?: AbortSignal) =>
		apiFetch<ProductListResponse>("/products", { query: { ...params }, signal }),
	// includeInactive: admin panel only (the backend ignores it for others).
	getById: (id: string, signal?: AbortSignal, includeInactive = false) =>
		apiFetch<Product>(`/products/${encodeURIComponent(id)}`, {
			signal,
			query: includeInactive ? { includeInactive: true } : undefined,
		}),
	create: (input: ProductInput) => apiFetch<Product>("/products", { method: "POST", body: input }),
	update: (id: string, changes: Partial<ProductInput>) =>
		apiFetch<Product>(`/products/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	// Soft delete: the backend sets active: false.
	remove: (id: string) => apiFetch<void>(`/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
	permanentDelete: (id: string, password: string) =>
		apiFetch<{ message?: string }>(`/products/${encodeURIComponent(id)}/permanent`, {
			method: "DELETE",
			body: { password },
		}),
	duplicate: (id: string) =>
		apiFetch<Product>(`/products/${encodeURIComponent(id)}/duplicate`, { method: "POST" }),
};
