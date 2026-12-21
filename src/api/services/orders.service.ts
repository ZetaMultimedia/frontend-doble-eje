import { apiFetch, apiFetchBlob } from "../client";
import { ORDERS_URL } from "../config";
import type {
	ManualOrderInput,
	NewOrderInput,
	Order,
	OrderDeliveryInput,
	OrderStatus,
	PaymentReviewInput,
} from "../types";

export const ordersService = {
	create: (input: NewOrderInput) => apiFetch<Order>(ORDERS_URL, { method: "POST", body: input }),
		createManual: (input: ManualOrderInput) =>
		apiFetch<Order>(`${ORDERS_URL}/manual`, { method: "POST", body: input }),
	// Delivery data travels with the status change (the backend sets it there).
	updateStatus: (id: string, status: OrderStatus, delivery: OrderDeliveryInput = {}) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/status`, {
			method: "PATCH",
			body: { status, ...delivery },
		}),
	updatePayment: (id: string, input: PaymentReviewInput) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/payment`, {
			method: "PATCH",
			body: input,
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

// El archivo solo se sirve a través del backend, al dueño, al Master Admin y a los
	// usuarios que el backend lista como visores.
	getReceiptFile: (id: string, signal?: AbortSignal) =>
	apiFetchBlob(`${ORDERS_URL}/${encodeURIComponent(id)}/receipt`, { signal }),
	// Responde con el pedido actualizado: el pago puede volver a PENDING.
	deleteReceipt: (id: string) =>
	apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/receipt`, { method: "DELETE" }),
 };
