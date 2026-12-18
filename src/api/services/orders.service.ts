import { apiFetch } from "../client";
import { ORDERS_URL } from "../config";
import type { ManualOrderInput, NewOrderInput, Order, OrderStatus } from "../types";

export const ordersService = {
	create: (input: NewOrderInput) => apiFetch<Order>(ORDERS_URL, { method: "POST", body: input }),
		createManual: (input: ManualOrderInput) =>
		apiFetch<Order>(`${ORDERS_URL}/manual`, { method: "POST", body: input }),
	updateStatus: (id: string, status: OrderStatus) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/status`, {
			method: "PATCH",
			body: { status },
		}),
	listMine: (signal?: AbortSignal) => apiFetch<Order[]>(`${ORDERS_URL}/me`, { signal }),
	// Admin / Master Admin only.
	list: (signal?: AbortSignal) => apiFetch<Order[]>(ORDERS_URL, { signal }),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}`, { signal }),
	// 53 - endpoint/payment-receipts (optional for both payment methods).
	uploadReceipt: (id: string, file: File) => {
		const form = new FormData();
		form.append("receipt", file);
		return apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/receipt`, { method: "POST", body: form });
	},
};
