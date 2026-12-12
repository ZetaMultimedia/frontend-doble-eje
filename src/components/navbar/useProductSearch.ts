import { useEffect, useState } from "react";

export interface ProductSuggestion {
	id: string;
	name: string;
	price: number;
	currency: "ARS" | "USD";
	category: string | null;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";
const MAX_SUGGESTIONS = 6;
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function parseSuggestion(value: unknown): ProductSuggestion | null {
	if (
		!isRecord(value) ||
		typeof value._id !== "string" ||
		typeof value.name !== "string" ||
		typeof value.price !== "number"
	) {
		return null;
	}

	const category = isRecord(value.category_id) && typeof value.category_id.name === "string"
		? value.category_id.name
		: null;

	return {
		id: value._id,
		name: value.name,
		price: value.price,
		currency: value.currency === "USD" ? "USD" : "ARS",
		category,
	};
}

async function fetchSuggestions(query: string, signal: AbortSignal) {
	const params = new URLSearchParams({
		search: query,
		limit: String(MAX_SUGGESTIONS),
		sort: "name",
	});
	const res = await fetch(`${API_URL}/products?${params.toString()}`, {
		credentials: "include",
		signal,
	});
	if (!res.ok) throw new Error("No pudimos buscar productos.");
	const payload: unknown = await res.json();
	const items = isRecord(payload) && Array.isArray(payload.items) ? payload.items : [];
	return items
		.map(parseSuggestion)
		.filter((item): item is ProductSuggestion => item !== null);
}

// Debounced name search against the public products endpoint. The result is
// only used to show suggestions in the navbar; pressing Enter goes to the
// catalog with the whole query.
export function useProductSearch(query: string, enabled: boolean) {
	const trimmed = query.trim();
	const [result, setResult] = useState<{ query: string; items: ProductSuggestion[] }>({
		query: "",
		items: [],
	});

	useEffect(() => {
		if (!enabled || trimmed.length < MIN_QUERY_LENGTH) return;

		const controller = new AbortController();
		const timer = setTimeout(() => {
			fetchSuggestions(trimmed, controller.signal)
				.then((items) => {
					if (!controller.signal.aborted) setResult({ query: trimmed, items });
				})
				.catch((error: unknown) => {
					if (!controller.signal.aborted) {
						console.error("Error al buscar productos", error);
						setResult({ query: trimmed, items: [] });
					}
				});
		}, DEBOUNCE_MS);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [trimmed, enabled]);

	// A result only belongs to the query that produced it, so stale names are
	// never shown while the next request is in flight.
	const suggestions = result.query === trimmed ? result.items : [];
	const loading =
		enabled && trimmed.length >= MIN_QUERY_LENGTH && result.query !== trimmed;

	return { suggestions, loading };
}
