import { apiFetch } from "../client";
import type { Category } from "../types";

export interface KitCompatibilityRule {
	requiredSubcategoryIds: (string | Pick<Category, "_id" | "name">)[];
	allowedSubcategoryIds: (string | Pick<Category, "_id" | "name">)[];
	combinations: { subcategoryIds: (string | Pick<Category, "_id" | "name">)[]; quantity?: number }[];
}

export interface AdminKit {
	_id: string;
	name: string;
	active: boolean;
	compatibility: KitCompatibilityRule;
}

export interface KitInput {
	name: string;
	compatibility: {
		requiredSubcategoryIds: string[];
		allowedSubcategoryIds: string[];
		combinations?: { subcategoryIds: string[]; quantity?: number }[];
	};
	active?: boolean;
}

export interface KitComponentInput {
	product_id: string;
	quantity: number;
}

export interface KitValidationInput {
	components: KitComponentInput[];
	quantity?: number;
	kit_id?: string;
	productId?: string;
	product_id?: string;
}

export interface KitValidationResult {
	valid: boolean;
	invalid?: boolean;
	message?: string;
	reason?: string;
	ruleRevision?: string;
	rule_revision?: string;
	currency?: "ARS" | "USD";
	total?: number;
	subtotal?: number;
	errors?: string[];
	[extra: string]: unknown;
}

function unwrapArray(value: unknown): unknown[] | undefined {
	if (Array.isArray(value)) return value;
	if (!value || typeof value !== "object") return undefined;
	const record = value as Record<string, unknown>;
	for (const key of ["subcategories", "compatibleSubcategories", "compatible_subcategories", "categoryIds", "categories", "items", "data"]) {
		if (Array.isArray(record[key])) return record[key];
	}
	return undefined;
}

export function normalizeCompatibility(value: unknown) {
	const raw = unwrapArray(value) ?? [];
	const subcategoryIds = raw
		.map((item) => {
			if (typeof item === "string") return item;
			if (!item || typeof item !== "object") return null;
			const record = item as Record<string, unknown>;
			return (
				(typeof record._id === "string" && record._id) ||
				(typeof record.id === "string" && record.id) ||
				(typeof record.subcategoryId === "string" && record.subcategoryId) ||
				(typeof record.categoryId === "string" && record.categoryId) ||
				null
			);
		})
		.filter((id): id is string => Boolean(id));

	let ruleRevision: string | undefined;
	let kitId: string | undefined;
	if (value && typeof value === "object") {
		const record = value as Record<string, unknown>;
		if (typeof record.ruleRevision === "string") ruleRevision = record.ruleRevision;
		if (typeof record.rule_revision === "string") ruleRevision = record.rule_revision;
		const kits = Array.isArray(record.kits) ? record.kits : [];
		const firstKit = kits[0];
		if (firstKit && typeof firstKit === "object" && typeof (firstKit as Record<string, unknown>)._id === "string") {
			kitId = (firstKit as Record<string, string>)._id;
		}
	}
	return { subcategoryIds: [...new Set(subcategoryIds)], ruleRevision, kitId };
}

export const kitsService = {
	adminList: (signal?: AbortSignal) =>
		apiFetch<AdminKit[]>("/kits?includeInactive=true", { signal }),
	adminCreate: (input: KitInput) =>
		apiFetch<AdminKit>("/kits", { method: "POST", body: input }),
	adminUpdate: (id: string, input: Partial<KitInput>) =>
		apiFetch<AdminKit>(`/kits/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
	compatibility: (productId: string, signal?: AbortSignal) =>
		apiFetch<unknown>(`/products/${encodeURIComponent(productId)}/compatible`, { signal }),
	validate: (input: KitValidationInput) =>
		apiFetch<KitValidationResult>("/kits/validate", { method: "POST", body: input }),
};
