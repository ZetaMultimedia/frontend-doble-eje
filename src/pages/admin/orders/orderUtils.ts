import type { Order, OrderStatus } from "@/api/types";

export const STATUS: Record<OrderStatus, { label: string; bg: string }> = {
	PENDING: { label: "Pago pendiente", bg: "warning" },
	PAID: { label: "Pagado", bg: "success" },
	CANCELLED: { label: "Cancelado", bg: "secondary" },
};
export function customer(order: Order) {
	const user = typeof order.user_id === "object" ? order.user_id : null;
	if (order.source === "MANUAL" && order.customer_name) return order.customer_name;
	if (!user) return "Sin datos";
	return [user.firstName, user.lastName].filter(Boolean).join(" ") || String(user.email ?? "Sin datos");
}
export const email = (order: Order) => (typeof order.user_id === "object" ? String(order.user_id.email ?? "") : "");
export const date = (value: string) => new Date(value).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });