import { ApiError } from "@/api/errors";
import type { NewOrderInput, Order, PaymentMethod } from "@/api/types";
import type { CartLine } from "@/store/cart.store";

// Cart lines -> POST /api/orders. Only ids and quantities travel: prices,
// discount and total are computed again by the backend.
export function buildOrderInput(
	lines: CartLine[],
	paymentMethod: PaymentMethod,
	coupon?: string,
	deliveryAddress?: string,
): NewOrderInput {
	const items: NewOrderInput["items"] = [];
	const kits: NonNullable<NewOrderInput["kits"]> = [];
	for (const line of lines) {
		if (line.type === "product") {
			items.push({ product_id: line.productId, quantity: line.quantity });
		} else {
			kits.push({
				...(line.kitId && { kit_id: line.kitId }),
				quantity: line.quantity,
				components: line.components.map((part) => ({ product_id: part.productId, quantity: part.quantity })),
			});
		}
	}
	return {
		items,
		...(kits.length > 0 && { kits }),
		...(coupon && { coupon }),
		...(deliveryAddress && { delivery_address: deliveryAddress }),
		payment_method: paymentMethod,
	};
}

// Units per product, products and kit parts together (what the order holds).
function unitsByProduct(input: Pick<NewOrderInput, "items" | "kits">) {
	const units = new Map<string, number>();
	const add = (id: string, quantity: number) => units.set(id, (units.get(id) ?? 0) + quantity);
	input.items.forEach((item) => add(item.product_id, item.quantity));
	input.kits?.forEach((kit) => kit.components.forEach((part) => add(part.product_id, part.quantity * kit.quantity)));
	return units;
}

// After a lost connection the order may exist anyway. This finds an order of
// this customer created since the attempt with exactly these products, so a
// retry shows it instead of creating a second one.
export function findCreatedOrder(orders: Order[], input: NewOrderInput, since: number): Order | undefined {
	const wanted = unitsByProduct(input);
	return orders.find((order) => {
		if (new Date(order.createdAt).getTime() < since) return false;
		if ((order.payment_method ?? "CASH") !== (input.payment_method ?? "CASH")) return false;
		const got = new Map<string, number>();
		order.items.forEach((item) => got.set(String(item.product_id), (got.get(String(item.product_id)) ?? 0) + item.quantity));
		return got.size === wanted.size && [...wanted].every(([id, quantity]) => got.get(id) === quantity);
	});
}

// The request may have reached the server: no answer, or a gateway error.
export const mayHaveBeenCreated = (error: unknown) =>
	error instanceof ApiError && (error.isNetworkError || error.status >= 502);

export function orderErrorMessage(error: unknown): string {
	if (!(error instanceof ApiError) || error.isNetworkError) {
		return "No pudimos conectar con el servidor. Tu carrito sigue guardado: probá de nuevo.";
	}
	if (error.status === 401) return "Tu sesión expiró. Iniciá sesión de nuevo para terminar la compra.";
	if (error.fieldErrors.coupon) return error.fieldErrors.coupon;
	if (error.status === 400) {
		const message = error.message;
		if (/stock/i.test(message)) return "Alguno de los productos se quedó sin stock suficiente. Revisá el carrito.";
		if (/disponible/i.test(message)) return "Alguno de los productos ya no está disponible. Revisá el carrito.";
		if (/moneda/i.test(message)) return "Los productos en pesos y en dólares se compran en pedidos separados.";
		if (/kit/i.test(message)) return "Uno de los kits no cumple las reglas de compatibilidad. Revisalo en el carrito.";
		return message;
	}
	if (error.status === 429) return "Hiciste demasiados intentos. Esperá un momento y probá de nuevo.";
	return "Algo salió mal al crear el pedido. Tu carrito sigue guardado: probá de nuevo.";
}
