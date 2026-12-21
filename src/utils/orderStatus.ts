import type { OrderStatus } from "@/api/types";

// The order lifecycle as the backend has it (43 - endpoint/shipping): the
// payment first, then the delivery steps.
export const ORDER_STATUSES: OrderStatus[] = [
	"PENDING",
	"PAID",
	"PREPARING",
	"SCHEDULED",
	"IN_DISTRIBUTION",
	"DELIVERED",
	"CANCELLED",
];

export interface OrderStatusInfo {
	label: string;
	bg: string;
	text?: "dark";
	// Button text to move an order to this status.
	action: string;
}

export const ORDER_STATUS_INFO: Record<OrderStatus, OrderStatusInfo> = {
	PENDING: { label: "Pago pendiente", bg: "warning", text: "dark", action: "Volver a pendiente" },
	PAID: { label: "Pagado", bg: "success", action: "Marcar como pagado" },
	PREPARING: { label: "En preparación", bg: "info", text: "dark", action: "Pasar a preparación" },
	SCHEDULED: { label: "Entrega programada", bg: "primary", action: "Programar entrega" },
	IN_DISTRIBUTION: { label: "En reparto", bg: "primary", action: "Salió a reparto" },
	DELIVERED: { label: "Entregado", bg: "success", action: "Marcar como entregado" },
	CANCELLED: { label: "Cancelado", bg: "secondary", action: "Cancelar pedido" },
};

// Same transitions as PATCH /api/orders/:id/status.
export const ORDER_STATUS_NEXT: Record<OrderStatus, OrderStatus[]> = {
	PENDING: ["PAID", "CANCELLED"],
	PAID: ["PREPARING", "CANCELLED"],
	PREPARING: ["SCHEDULED", "CANCELLED"],
	SCHEDULED: ["IN_DISTRIBUTION", "CANCELLED"],
	IN_DISTRIBUTION: ["DELIVERED", "CANCELLED"],
	DELIVERED: [],
	CANCELLED: [],
};

// A status this version doesn't know (a newer backend) shows as is instead
// of breaking the page.
export function orderStatusInfo(status: string): OrderStatusInfo {
	return ORDER_STATUS_INFO[status as OrderStatus] ?? { label: status, bg: "secondary", action: status };
}

export const nextOrderStatuses = (status: string): OrderStatus[] => ORDER_STATUS_NEXT[status as OrderStatus] ?? [];
