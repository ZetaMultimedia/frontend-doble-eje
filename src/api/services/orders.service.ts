import { apiFetch } from "../client";
import { ORDERS_URL } from "../config";
import type { NewOrderInput, Order } from "../types";

export const ordersService = {
	create: (input: NewOrderInput) => apiFetch<Order>(ORDERS_URL, { method: "POST", body: input }),
	listMine: (signal?: AbortSignal) => apiFetch<Order[]>(`${ORDERS_URL}/me`, { signal }),
	// Admin / Master Admin only.
	list: (signal?: AbortSignal) => apiFetch<Order[]>(ORDERS_URL, { signal }),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}`, { signal }),
};
