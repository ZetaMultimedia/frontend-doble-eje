import { apiFetch } from "../client";
import type { Paginated, Product, ProductInput, ProductListParams } from "../types";

export const productsService = {
	list: (params: ProductListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<Product>>("/products", { query: { ...params }, signal }),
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
};
