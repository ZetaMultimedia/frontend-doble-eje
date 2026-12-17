import { apiFetch } from "../client";
import type { Currency } from "../types";

export type PaymentMethod = "CASH" | "DIRECT_WIRE";
export type PaymentStatus = "PENDING" | "RECEIPT_SENT" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface MetricsParams {
	from?: string;
	to?: string;
	zone?: string;
	customer?: string;
	product?: string;
	kit?: string;
	method?: PaymentMethod;
	status?: PaymentStatus;
	limit?: number;
}

export interface Sales {
	currency: Currency;
	orders: number;
	revenue: number;
	averageTicket: number;
	units: number;
}

export interface Payment {
	paymentMethod: PaymentMethod;
	paymentStatus: PaymentStatus;
	currency: Currency;
	orders: number;
	amount: number;
}

export interface MetricsSummary {
	sales: Sales[];
	payments: Payment[];
	reservations: { orders: number; units: number };
	stock: { activeProducts: number; units: number; outOfStock: number; lowStock: number };
	coupons: { code: string; paymentMethod: PaymentMethod; currency: Currency; orders: number; revenue: number; discount: number }[];
}

export interface MetricsZones {
	zones: { zoneId: string; name: string; deliveries: number; deliveryDays: number[]; sales: Sales[] }[];
	unassigned: Sales[];
}

export interface MetricsActivity {
	days: (Payment & { date: string })[];
}

export interface MetricsCustomers {
	customers: {
		userId: string;
		currency: Currency;
		firstName: string;
		lastName: string;
		email: string;
		orders: number;
		revenue: number;
		lastPurchase: string;
	}[];
}

interface Line {
	currency: Currency;
	name: string;
	revenue: number;
}

export interface MetricsProducts {
	products: (Line & { productId: string; categoryId?: string; stock?: number; units: number; orders: number })[];
	kits: (Line & { kitId: string | null; quantity: number })[];
	kitComponents: (Line & { kitId: string | null; productId: string; units: number })[];
}

const get = <T>(path: string, params: MetricsParams, signal?: AbortSignal) =>
	apiFetch<T>(`/metrics/${path}`, { query: { ...params }, signal });

// Solo Admin y Master Admin.
export const metricsService = {
	summary: (params: MetricsParams, signal?: AbortSignal) => get<MetricsSummary>("summary", params, signal),
	zones: (params: MetricsParams, signal?: AbortSignal) => get<MetricsZones>("zones", params, signal),
	activity: (params: MetricsParams, signal?: AbortSignal) => get<MetricsActivity>("activity", params, signal),
	customers: (params: MetricsParams, signal?: AbortSignal) => get<MetricsCustomers>("customers", params, signal),
	products: (params: MetricsParams, signal?: AbortSignal) => get<MetricsProducts>("products", params, signal),
};