import { ApiError } from "../errors";
import { apiFetch } from "../client";
import type { Product } from "../types";

export interface KitComponentInput {
	product_id: string;
	quantity: number;
}

// POST /api/kits/validate. kit_id says which kit rules apply: the backend
// rejects kits without it when creating the order.
export interface KitValidationInput {
	kit_id?: string;
	components: KitComponentInput[];
	quantity?: number;
}

export interface KitValidationResult {
	valid: boolean;
	message?: string;
	currency?: "ARS" | "USD";
	total?: number;
	errors?: { code?: string; message?: string }[];
	[extra: string]: unknown;
}

export interface KitSummary {
	_id: string;
	name: string;
}

// GET /api/products/:id/compatible: the kits the product belongs to, the
// subcategories those kits combine and the compatible products.
export interface KitCompatibility {
	kits: KitSummary[];
	subcategoryIds: string[];
	items: Product[];
}

export function normalizeCompatibility(value: unknown): KitCompatibility {
	const record = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
	const kits = Array.isArray(record.kits)
		? (record.kits as KitSummary[]).filter((kit) => kit && typeof kit._id === "string")
		: [];
	const subcategoryIds = Array.isArray(record.subcategories)
		? (record.subcategories as unknown[]).map(String)
		: [];
	const items = Array.isArray(record.items) ? (record.items as Product[]) : [];
	return { kits, subcategoryIds: [...new Set(subcategoryIds)], items };
}

// The first message the backend gave for an invalid kit.
export function kitErrorMessage(result: Pick<KitValidationResult, "message" | "errors">) {
	return result.errors?.find((error) => error?.message)?.message ?? result.message ?? "El kit no cumple las reglas actuales.";
}

export const kitsService = {
	compatibility: (productId: string, kitId?: string, signal?: AbortSignal) =>
		apiFetch<unknown>(`/products/${encodeURIComponent(productId)}/compatible`, {
			query: { limit: 50, ...(kitId && { kit_id: kitId }) },
			signal,
		}),
	// An invalid kit comes back as 400 with the reasons: that is a result, not a failure.
	validate: async (input: KitValidationInput): Promise<KitValidationResult> => {
		try {
			return await apiFetch<KitValidationResult>("/kits/validate", { method: "POST", body: input });
		} catch (error) {
			if (error instanceof ApiError && error.status === 400 && error.data && typeof error.data === "object") {
				const data = error.data as KitValidationResult;
				return { ...data, valid: false, message: kitErrorMessage(data) };
			}
			throw error;
		}
	},
};
