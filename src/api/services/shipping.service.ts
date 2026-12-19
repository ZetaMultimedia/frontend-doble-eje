import { apiFetch } from "../client";
import type { DeliveryStatus, Order } from "../types";

export interface ShippingScheduleInput {
	status?: DeliveryStatus;
	preparationAt?: string;
	scheduledAt?: string;
	deliveryDay?: number;
	zoneId?: string | null;
}

export const shippingService = {
	list: (signal?: AbortSignal) => apiFetch<Order[]>("/shipping", { signal }),
	update: (orderId: string, input: ShippingScheduleInput) =>
		apiFetch<Order>(`/shipping/${encodeURIComponent(orderId)}`, { method: "PATCH", body: input }),
	assignZone: (orderId: string, zoneId: string | null) =>
		apiFetch<Order>(`/shipping/${encodeURIComponent(orderId)}/zone`, {
			method: "PATCH",
			body: { zoneId },
		}),
};
