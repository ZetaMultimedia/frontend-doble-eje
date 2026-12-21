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

export interface AdminUser extends AuthUser {
	_id?: string;
	createdAt?: string;
	updatedAt?: string;
}

export interface UserListParams {
	page?: number;
	limit?: number;
	search?: string;
	role?: UserRole;
	active?: boolean;
}

export interface CreateUserInput {
	name: string;
	lastname: string;
	email: string;
	password: string;
	role: UserRole;
	active: boolean;
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, "password">>;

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
	parent_id?: string | null;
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
	// Kit compatibility goes by subcategory (40 - endpoint/compatibility).
	subcategory_id?: string | { _id: string; name?: string } | null;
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

export type OrderStatus =
	| "PENDING"
	| "PAID"
	| "PREPARING"
	| "SCHEDULED"
	| "IN_DISTRIBUTION"
	| "DELIVERED"
	| "CANCELLED";

// Delivery data an admin sets with a status change (43 - endpoint/shipping).
export interface OrderDeliveryInput {
	delivery_address?: string;
	delivery_zone_id?: string;
	scheduled_delivery_date?: string;
	// 0 = Sunday … 6 = Saturday.
	scheduled_delivery_day?: number;
}

// A zone is an area drawn on the map (GeoJSON, points as [longitude, latitude]).
export interface ZoneArea {
	type: "Polygon";
	coordinates: [number, number][][];
}

export interface Zone {
	_id: string;
	name: string;
	description?: string;
	area: ZoneArea;
	deliveryDays: number[];
	color?: string;
	active?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface ZoneInput {
	name: string;
	description?: string;
	area: ZoneArea;
	deliveryDays: number[];
	color?: string;
	active?: boolean;
}

export interface OrderItem {
	product_id: string;
	name: string;
	unit_price: number;
	quantity: number;
	subtotal: number;
	promo?: string;
	category_name?: string;
	subcategory_name?: string;
}

export type PaymentMethod = "CASH" | "DIRECT_WIRE";
export type PaymentStatus = "PENDING" | "RECEIPT_SENT" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface PaymentEvent {
	from?: PaymentStatus;
	to: PaymentStatus;
	by: string;
	reviewerName?: string;
	at: string;
	reason?: string;
}

export interface PaymentReviewInput {
	paymentStatus: "IN_REVIEW" | "APPROVED" | "REJECTED";
	reason?: string;
}

// Receipt uploaded by the customer (53 - endpoint/payment-receipts).
export interface PaymentReceipt {
	url: string;
	mime_type: string;
	size: number;
	uploaded_at: string;
}

export interface OrderKit {
	kit_id?: string;
	name?: string;
	quantity: number;
	currency: Currency;
	total: number;
	components: OrderItem[];
}

export interface Order {
	_id: string;
	user_id: string | { _id: string; [key: string]: unknown };
	items: OrderItem[];
	kits?: OrderKit[];
	// Before the coupon discount. Orders older than the coupons card don't have them.
	subtotal?: number;
	discount?: number;
	total: number;
	currency: Currency;
	coupon?: string;
	status: OrderStatus;
	// Orders older than the payment card don't have them: they count as a
	// pending cash payment.
	payment_method?: PaymentMethod;
	payment_status?: PaymentStatus;
	payment_rejection_reason?: string;
	payment_history?: PaymentEvent[];
	receipt?: PaymentReceipt;
	source?: "ONLINE" | "MANUAL";
	customer_name?: string;
	delivery_address?: string;
	delivery_zone_id?: string | { _id: string; name?: string } | null;
	delivery_zone_name?: string;
	scheduled_delivery_date?: string;
	scheduled_delivery_day?: number;
	history?: { from?: OrderStatus; to: OrderStatus; by: string; at: string }[];
	createdAt: string;
	updatedAt: string;
}

export interface ManualOrderInput extends NewOrderInput {
	customer_name?: string;
	customer_email?: string;
}

export interface OrderLineInput {
	product_id: string;
	quantity: number;
}

// POST /api/orders. Prices, discount and total are always computed by the
// backend; kits are validated against their compatibility rules there too.
export interface NewOrderInput {
	items: OrderLineInput[];
	// Component quantities are per kit; `quantity` is how many kits.
	kits?: { kit_id?: string; quantity: number; components: OrderLineInput[] }[];
	coupon?: string;
	payment_method?: PaymentMethod;
	delivery_address?: string;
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
