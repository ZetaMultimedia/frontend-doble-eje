import { apiFetch, apiFetchBlob } from "../client";
import { ORDERS_URL } from "../config";
import { normalizeOrder } from "./shipping.service";
import type {
	ManualOrderInput,
	NewOrderInput,
	Order,
	OrderStatus,
	PaymentReviewInput,
} from "../types";

export const ordersService = {
	create: (input: NewOrderInput) => apiFetch<Order>(ORDERS_URL, { method: "POST", body: input }),
		createManual: (input: ManualOrderInput) =>
		apiFetch<Order>(`${ORDERS_URL}/manual`, { method: "POST", body: input }),
	updateStatus: (id: string, status: OrderStatus) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/status`, {
			method: "PATCH",
			body: { status },
		}),
	updatePayment: (id: string, input: PaymentReviewInput) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/payment`, {
			method: "PATCH",
			body: { status: input.paymentStatus, reason: input.reason },
		}),
	cancel: (id: string) =>
		apiFetch<Order>(`${ORDERS_URL}/${encodeURIComponent(id)}/cancel`, { method: "POST", body: {} }),
	listMine: async (signal?: AbortSignal) =>
		(await apiFetch(`${ORDERS_URL}/me`, { signal }) as Parameters<typeof normalizeOrder>[0][]).map(normalizeOrder),
	// Admin / Master Admin only.
	list: async (signal?: AbortSignal) =>
		(await apiFetch(ORDERS_URL, { signal }) as Parameters<typeof normalizeOrder>[0][]).map(normalizeOrder),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<Parameters<typeof normalizeOrder>[0]>(`${ORDERS_URL}/${encodeURIComponent(id)}`, { signal }).then(normalizeOrder),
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
