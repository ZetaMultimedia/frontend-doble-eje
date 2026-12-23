import { apiFetch } from "../client";
import type { DeliveryStatus, Order } from "../types";

export interface ShippingScheduleInput {
	status?: DeliveryStatus;
	preparationAt?: string;
	scheduledAt?: string;
	deliveryDay?: number;
	zoneId?: string | null;
}

type BackendOrder = Omit<Order, "status"> & {
	status: "PENDING" | "PAID" | "PREPARING" | "SCHEDULED" | "IN_DISTRIBUTION" | "DELIVERED" | "CANCELLED";
	delivery_address?: string;
	delivery_zone_id?: string | { _id: string; name?: string };
	delivery_zone_name?: string;
	scheduled_delivery_date?: string;
	scheduled_delivery_day?: number;
};

function toDeliveryStatus(status: BackendOrder["status"]): DeliveryStatus | undefined {
	if (status === "PREPARING") return "IN_PREPARATION";
	if (status === "SCHEDULED" || status === "IN_DISTRIBUTION" || status === "DELIVERED") return status;
	return undefined;
}

function toOrderStatus(status: BackendOrder["status"]): Order["status"] {
	if (status === "PENDING" || status === "PAID" || status === "CANCELLED") return status;
	return "PAID";
}

export function normalizeOrder(order: BackendOrder): Order {
	const zoneId = typeof order.delivery_zone_id === "object" ? order.delivery_zone_id?._id : order.delivery_zone_id;
	return {
		...order,
		status: toOrderStatus(order.status),
		deliveryAddress: order.delivery_address ? { street: order.delivery_address } : order.deliveryAddress,
		zone_id: zoneId ? { _id: zoneId, name: order.delivery_zone_name } : order.zone_id,
		delivery: {
			...(order.delivery ?? {}),
			status: toDeliveryStatus(order.status) ?? order.delivery?.status ?? "IN_PREPARATION",
			zone_id: zoneId,
			deliveryDay: order.scheduled_delivery_day,
			scheduledAt: order.scheduled_delivery_date,
		},
	};
}

function toBackendInput(input: ShippingScheduleInput) {
	return {
		...(input.status && { status: input.status === "IN_PREPARATION" ? "PREPARING" : input.status }),
		...(input.scheduledAt && { scheduled_delivery_date: input.scheduledAt }),
		...(input.deliveryDay !== undefined && { scheduled_delivery_day: input.deliveryDay }),
		...(input.zoneId !== undefined && { delivery_zone_id: input.zoneId ?? undefined }),
	};
}

export const shippingService = {
	list: async (signal?: AbortSignal) =>
		(await apiFetch<BackendOrder[]>("/orders", { signal })).map(normalizeOrder),
	update: (orderId: string, input: ShippingScheduleInput) =>
		apiFetch<BackendOrder>(`/orders/${encodeURIComponent(orderId)}/status`, {
			method: "PATCH",
			body: toBackendInput(input),
		}).then(normalizeOrder),
	assignZone: (orderId: string, zoneId: string | null) =>
		apiFetch<BackendOrder>(`/orders/${encodeURIComponent(orderId)}/delivery`, {
			method: "PATCH",
			body: toBackendInput({ zoneId }),
		}).then(normalizeOrder),
};
