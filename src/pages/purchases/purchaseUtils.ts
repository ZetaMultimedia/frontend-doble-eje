import type { OrderStatus } from "@/api/types";

export const PURCHASE_STATUS: Record<OrderStatus, { label: string; bg: string; text?: "dark" }> = {
	PENDING: { label: "Pago pendiente", bg: "warning", text: "dark" },
	PAID: { label: "Pagado", bg: "success" },
	CANCELLED: { label: "Cancelado", bg: "secondary" },
};

export function statusLabel(status: OrderStatus) {
	return PURCHASE_STATUS[status].label;
}

export function formatPurchaseDate(value: string) {
	return new Date(value).toLocaleString("es-AR", {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

export function shortOrderId(id: string) {
	return id.slice(-6).toUpperCase();
}

export function countOrderItems(items: { quantity: number }[]) {
	return items.reduce((total, item) => total + item.quantity, 0);
}
