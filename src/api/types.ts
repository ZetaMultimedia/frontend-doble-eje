// Response types of the backend API.

export type UserRole = "MASTER_ADMIN" | "ADMIN" | "CLIENT";
export type Currency = "ARS" | "USD";

export interface AuthUser {
	id: string;
	name: string;
	lastname: string;
	email: string;
	role: UserRole;
	active: boolean;
}

export interface Paginated<T> {
	items: T[];
	page: number;
	limit: number;
	total: number;
	totalPages: number;
}

export interface Category {
	_id: string;
	name: string;
	description: string;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface ProductImage {
	url: string;
	public_id: string;
}

export interface Product {
	_id: string;
	name: string;
	description: string;
	price: number;
	currency: Currency;
	stock: number;
	active: boolean;
	// Populated with { _id, name } in GET responses.
	category_id: Pick<Category, "_id" | "name"> | string | null;
	createdBy_id: string;
	images: ProductImage[];
	createdAt: string;
	updatedAt: string;
}

export type ProductSort = "newest" | "price_asc" | "price_desc" | "name";

export interface ProductListParams {
	page?: number;
	limit?: number;
	category?: string;
	search?: string;
	sort?: ProductSort;
	// Admin panel only: the backend ignores it for clients and visitors.
	includeInactive?: boolean;
}

export interface ProductInput {
	name: string;
	description: string;
	price: number;
	stock: number;
	category_id: string;
	currency?: Currency;
	active?: boolean;
	images?: ProductImage[];
}

export interface CategoryInput {
	name: string;
	description?: string;
	isActive?: boolean;
}

export type OrderStatus = "PENDING" | "PAID" | "CANCELLED";

export interface OrderItem {
	product_id: string;
	name: string;
	unit_price: number;
	quantity: number;
	subtotal: number;
	promo?: string;
}

export interface Order {
	_id: string;
	user_id: string | { _id: string; [key: string]: unknown };
	items: OrderItem[];
	total: number;
	currency: Currency;
	coupon?: string;
	status: OrderStatus;
	cash_payment: boolean;
	source?: "ONLINE" | "MANUAL";
	customer_name?: string;
	mercadopago_payment_id?: string;
	history?: { from?: OrderStatus; to: OrderStatus; by: string; at: string }[];
	createdAt: string;
	updatedAt: string;
}

export interface ManualOrderInput extends NewOrderInput {
	customer_name?: string;
	customer_email?: string;
}

export interface NewOrderInput {
	items: { product_id: string; quantity: number }[];
}

export type InquiryType = "GENERAL" | "VISIT";
export type InquiryStatus = "NEW" | "CONTACTED" | "VISIT_SCHEDULED" | "CLOSED";

export interface Inquiry {
	_id: string;
	name: string;
	email: string;
	phone?: string;
	type: InquiryType;
	preferredDate?: string;
	preferredTime?: string;
	scheduledVisitAt?: string;
	message: string;
	status: InquiryStatus;
	notes: string;
	createdAt: string;
	updatedAt: string;
}

export interface InquiryListParams {
	page?: number;
	limit?: number;
	status?: InquiryStatus;
	type?: InquiryType;
}

export interface InquiryUpdateInput {
	status?: InquiryStatus;
	notes?: string;
	scheduledVisitAt?: string | null;
}

export interface CreateInquiryInput {
	name: string;
	email: string;
	phone?: string;
	type: InquiryType;
	preferredDate?: string;
	preferredTime?: string;
	message: string;
	website?: string;
}

export interface CreateInquiryResponse {
	message: string;
	id: string;
}
