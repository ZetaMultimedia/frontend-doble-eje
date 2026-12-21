import { orderStatusInfo } from "@/utils/orderStatus";

export function statusLabel(status: string) {
	return orderStatusInfo(status).label;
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
