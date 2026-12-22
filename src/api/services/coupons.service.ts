import { apiFetch } from "../client";
import type { Paginated } from "../types";

export type DiscountType = "percentage" | "fixed";
// En un kit: descuento solo en los componentes que cumplen, o en el kit completo.
export type AppliesTo = "components" | "kit";

export interface Coupon {
	_id: string;
	name: string; // código que escribe el cliente
	description?: string;
	discountType: DiscountType;
	value: number;
	startsAt?: string | null;
	expiration: string;
	active: boolean;
	pendingDeletion?: boolean;
	// Límite de usos; false = ilimitado.
	uses: number | false;
	usedCount: number;
	minAmount?: number | null;
	productIds: string[];
	categoryIds: string[];
	subcategoryIds: string[];
	appliesTo: AppliesTo;
	userId?: string | null;
}

export type CouponInput = Omit<Coupon, "_id" | "usedCount">;

interface RequestedLine {
	product_id: string;
	quantity: number;
}

export interface CouponCart {
	items?: RequestedLine[];
	kits?: { quantity: number; components: RequestedLine[] }[];
}

// Resultado de POST /coupons/validate: el backend recalcula con precios actuales.
export interface CouponValidation {
	code: string;
	discountType: DiscountType;
	value: number;
	appliesTo: AppliesTo;
	subtotal: number;
	discount: number;
	total: number;
}

export interface PaymentImpact {
	orders: number;
	paidOrders: number;
	cancelledOrders: number;
	revenue: number;
}

// Pedidos que usaron el cupón, por efectivo (CASH) y transferencia (DIRECT_WIRE).
export interface CouponImpact {
	code: string;
	usedCount: number;
	CASH: PaymentImpact;
	DIRECT_WIRE: PaymentImpact;
}

export interface CouponListParams {
	page?: number;
	limit?: number;
}

// Endpoints de cupones y promociones (gestión: Admin y Master Admin;
// validate: cualquier usuario con sesión).
export const couponsService = {
	list: (params: CouponListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<Coupon>>("/coupons", { query: { ...params }, signal }),
	create: (input: CouponInput) => apiFetch<Coupon>("/coupons", { method: "POST", body: input }),
	update: (id: string, changes: Partial<CouponInput>) =>
		apiFetch<Coupon>(`/coupons/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	impact: (id: string, signal?: AbortSignal) =>
		apiFetch<CouponImpact>(`/coupons/${encodeURIComponent(id)}/impact`, { signal }),
	remove: (id: string, password: string) =>
		apiFetch<{ message: string }>(`/coupons/${encodeURIComponent(id)}`, {
			method: "DELETE",
			body: { password },
		}),
	// Lo usan el carrito y el checkout: productos sueltos y/o kits con sus componentes.
	validate: (code: string, cart: CouponCart) =>
		apiFetch<CouponValidation>("/coupons/validate", { method: "POST", body: { code, ...cart } }),
};
