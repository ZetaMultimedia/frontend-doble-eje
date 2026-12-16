import type { Category } from "@/api/types";
import type { Coupon } from "@/api/services/coupons.service";

export type CouponStatus = "active" | "inactive" | "scheduled" | "expired" | "exhausted";

export const STATUS_LABEL: Record<CouponStatus, { label: string; bg: string }> = {
	active: { label: "Activo", bg: "success" },
	inactive: { label: "Desactivado", bg: "secondary" },
	scheduled: { label: "Programado", bg: "info" },
	expired: { label: "Vencido", bg: "warning" },
	exhausted: { label: "Agotado", bg: "dark" },
};

export const PAYMENT_LABEL = {
	CASH: "Efectivo (CASH)",
	DIRECT_WIRE: "Transferencia (DIRECT_WIRE)",
} as const;

export function getCouponStatus(coupon: Coupon, now = new Date()): CouponStatus {
	if (!coupon.active) return "inactive";
	if (new Date(coupon.expiration) < now) return "expired";
	if (coupon.uses !== false && coupon.usedCount >= coupon.uses) return "exhausted";
	if (coupon.startsAt && new Date(coupon.startsAt) > now) return "scheduled";
	return "active";
}

export const formatMoney = (amount: number) => `$${amount.toLocaleString("es-AR")}`;

export function formatDiscount(coupon: Coupon) {
	return coupon.discountType === "percentage" ? `${coupon.value}%` : formatMoney(coupon.value);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Resumen de condiciones para el listado.
export function describeConditions(coupon: Coupon): string[] {
	const parts: string[] = [];
	const { productIds, categoryIds, subcategoryIds } = coupon;
	if (productIds.length) parts.push(plural(productIds.length, "producto", "productos"));
	if (categoryIds.length) parts.push(plural(categoryIds.length, "categoría", "categorías"));
	if (subcategoryIds.length) parts.push(plural(subcategoryIds.length, "sub-categoría", "sub-categorías"));
	if (parts.length === 0) parts.push("Todo el catálogo");
	else parts.push(coupon.appliesTo === "kit" ? "Kit completo" : "Componentes del kit");
	if (coupon.minAmount) parts.push(`Mínimo ${formatMoney(coupon.minAmount)}`);
	if (coupon.userId) parts.push("Cliente específico");
	return parts;
}

// El backend todavía no modela sub-categorías: cuando una categoría traiga
// parent_id se tratará como sub-categoría y el formulario la ofrece aparte.
export const parentIdOf = (category: Category) =>
	(category as Category & { parent_id?: string | null }).parent_id ?? null;

// "2026-12-31" <-> fecha local, para los <input type="date">.
export const toDateInput = (iso?: string | null) =>
	iso ? new Date(iso).toLocaleDateString("en-CA") : "";
export const startOfDayIso = (date: string) => new Date(`${date}T00:00:00`).toISOString();
export const endOfDayIso = (date: string) => new Date(`${date}T23:59:59`).toISOString();