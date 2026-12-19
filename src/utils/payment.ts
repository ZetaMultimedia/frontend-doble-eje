import type { Order, PaymentMethod, PaymentStatus } from "@/api/types";
import { PAYMENT_METHODS, RECEIPT_MAX_MB, RECEIPT_TYPES } from "@/config/payment";

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
	CASH: PAYMENT_METHODS.CASH.label,
	DIRECT_WIRE: PAYMENT_METHODS.DIRECT_WIRE.label,
};

// Texts for the customer. Admin screens can reuse the labels.
export const PAYMENT_STATUS_INFO: Record<
	PaymentStatus,
	{ label: string; bg: string; text?: "dark"; help: string }
> = {
	PENDING: {
		label: "Pago pendiente",
		bg: "warning",
		text: "dark",
		help: "Todavía no registramos el pago. Lo confirmamos cuando lo recibimos.",
	},
	RECEIPT_SENT: {
		label: "Comprobante enviado",
		bg: "info",
		text: "dark",
		help: "Recibimos tu comprobante. Lo vamos a revisar.",
	},
	IN_REVIEW: {
		label: "Pago en revisión",
		bg: "info",
		text: "dark",
		help: "Estamos revisando el pago.",
	},
	APPROVED: { label: "Pago aprobado", bg: "success", help: "Tu pago está confirmado." },
	REJECTED: {
		label: "Pago rechazado",
		bg: "danger",
		help: "No pudimos confirmar el pago. Revisá el motivo y volvé a enviarlo.",
	},
	CANCELLED: { label: "Pago cancelado", bg: "secondary", help: "El pedido fue cancelado." },
};

// Orders saved before the payment card have no method or status: they count
// as a pending cash payment, like the backend does.
export const paymentMethodOf = (order: Pick<Order, "payment_method">): PaymentMethod =>
	order.payment_method ?? "CASH";

export function paymentStatusOf(order: Pick<Order, "payment_status" | "status">): PaymentStatus {
	if (order.payment_status) return order.payment_status;
	if (order.status === "PAID") return "APPROVED";
	if (order.status === "CANCELLED") return "CANCELLED";
	return "PENDING";
}

// The customer can send (or send again) a receipt while the payment is open.
export const canSendReceipt = (order: Pick<Order, "payment_status" | "status">) =>
	order.status === "PENDING" && ["PENDING", "REJECTED"].includes(paymentStatusOf(order));

// Checked before uploading so the customer doesn't wait for an upload that would fail.
export function receiptProblem(file: File): string | null {
	if (!RECEIPT_TYPES.includes(file.type)) return "Subí una imagen (JPG, PNG o WEBP) o un PDF.";
	if (file.size > RECEIPT_MAX_MB * 1024 * 1024) return `El archivo supera los ${RECEIPT_MAX_MB} MB.`;
	if (file.size === 0) return "El archivo está vacío.";
	return null;
}
// Misma regla que el backend: el cliente puede retirar el comprobante solo mientras
// nadie empezó a revisarlo. El Master Admin puede hacerlo en cualquier momento.
export const canRemoveReceipt = (
	order: Pick<Order, "payment_status" | "status" | "receipt">,
	isMasterAdmin = false,
) =>
	Boolean(order.receipt) &&
	(isMasterAdmin || (order.status === "PENDING" && paymentStatusOf(order) === "RECEIPT_SENT"));

export function formatFileSize(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}