import { apiFetch, apiFetchData } from "../client";
import type { Category, CategoryInput } from "../types";

// The categories endpoints answer { message, data }.
export const categoriesService = {
	// includeInactive only works for Admin / Master Admin; others get active ones.
	list: (includeInactive = false, signal?: AbortSignal) =>
		apiFetchData<Category[]>("/categories", {
			query: includeInactive ? { includeInactive: true } : undefined,
			signal,
		}),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetchData<Category>(`/categories/${encodeURIComponent(id)}`, { signal }),
	create: (input: CategoryInput) =>
		apiFetchData<Category>("/categories", { method: "POST", body: input }),
	update: (id: string, changes: Partial<CategoryInput>) =>
		apiFetchData<Category>(`/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	// 409 when the category still has products: deactivate it instead.
	remove: (id: string, password: string) =>
		apiFetch<{ message: string }>(`/categories/${encodeURIComponent(id)}`, {
			method: "DELETE",
			body: { password },
		}),
};
