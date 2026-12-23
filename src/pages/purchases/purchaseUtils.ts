import type { OrderStatus, PaymentStatus } from "@/api/types";

export const PURCHASE_STATUS: Record<OrderStatus, { label: string; bg: string; text?: "dark" }> = {
	PENDING: { label: "Pago pendiente", bg: "warning", text: "dark" },
	PAID: { label: "Pagado", bg: "success" },
	CANCELLED: { label: "Cancelado", bg: "secondary" },
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
	PENDING: "Pago pendiente",
	RECEIPT_SENT: "Comprobante enviado",
	IN_REVIEW: "Pago en revisión",
	APPROVED: "Pago aprobado",
	REJECTED: "Pago rechazado",
	CANCELLED: "Pago cancelado",
};

export function statusLabel(status: OrderStatus | PaymentStatus | string) {
	return PURCHASE_STATUS[status as OrderStatus]?.label ?? PAYMENT_LABEL[status as PaymentStatus] ?? "Estado actualizado";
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
