// Response types of the backend API.

export type UserRole = "MASTER_ADMIN" | "ADMIN" | "CLIENT" | "DRIVER" | "CONTRACTOR";
export type Currency = "ARS" | "USD";

export interface AuthUser {
	id: string;
	name: string;
	lastname: string;
	email: string;
	username?: string;
	mustChangePassword?: boolean;
	role: UserRole;
	active: boolean;
	featured: boolean;
	hidden: boolean;
}

export interface DeliveryLocation {
	address?: string;
	postalCode?: string;
	city?: string;
	province?: string;
	availableForShipping?: boolean;
	reference?: string;
	location: { type: "Point"; coordinates: [number, number] };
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

export type FeatureAvailability = "ACTIVE" | "UNDER_CONSTRUCTION" | "DISABLED";

export interface FeatureRolePermission {
	role: UserRole;
	actions: string[];
}

export interface FeatureAccess {
	featureKey: string;
	availability: FeatureAvailability;
	permissions: Partial<Record<UserRole, string[]>>;
	updatedAt: string;
	createdAt: string;
}

export interface FeatureAccessListResponse {
	features: FeatureAccess[];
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

export type NotificationEvent =
	| "SHIPPING_SCHEDULED"
	| "SHIPPING_SAME_DAY"
	| "PAYMENT_PENDING"
	| "PAYMENT_APPROVED"
	| "PAYMENT_REJECTED"
	| "ORDER_UNSCHEDULED"
	| "COUPON_RELEASED"
	| "COUPON_EXPIRING"
	| "VISIT_CONFIRMED"
	| "VISIT_SAME_DAY";

export type NotificationChannel = "IN_APP" | "EMAIL" | "PUSH" | "WHATSAPP";
export type NotificationState = "QUEUED" | "PROCESSING" | "SENT" | "FAILED";

export interface AppNotification {
	_id: string;
	userId: string;
	event: NotificationEvent;
	title: string;
	body: string;
	data: Record<string, unknown>;
	channels: NotificationChannel[];
	state: NotificationState;
	scheduledAt?: string;
	readAt?: string;
	createdAt: string;
	updatedAt: string;
}

export interface NotificationListResponse {
	items: AppNotification[];
	total: number;
	unread: number;
}

export interface Category {
	_id: string;
	name: string;
	description: string;
	isActive: boolean;
	parent_id?: string | { _id: string } | null;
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
	featured: boolean;
	hidden: boolean;
	// Populated with { _id, name } in GET responses.
	category_id: Pick<Category, "_id" | "name"> | string | null;
	subcategory_id?: Pick<Category, "_id" | "name"> | string | null;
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
	inactiveOnly?: boolean;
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
	featured?: boolean;
	hidden?: boolean;
}

export interface ProductListResponse extends Paginated<Product> {
	featuredTotal: number;
	hiddenTotal: number;
}

export interface TopSellingProduct {
	productId: string;
	units: number;
	orders: number;
}

export interface CategoryInput {
	name: string;
	description?: string;
	isActive?: boolean;
	parent_id?: string | null;
}

export type OrderStatus = "PENDING" | "PAID" | "CANCELLED";

export type DeliveryStatus = "IN_PREPARATION" | "SCHEDULED" | "IN_DISTRIBUTION" | "DELIVERED";

export interface DeliveryAddress {
	street?: string;
	number?: string;
	apartment?: string;
	neighborhood?: string;
	city?: string;
	postalCode?: string;
	reference?: string;
	latitude?: number;
	longitude?: number;
}

export interface DeliveryInfo {
	status: DeliveryStatus;
	zone_id?: string | null;
	deliveryDay?: number;
	preparationAt?: string;
	scheduledAt?: string;
	deliveredAt?: string;
}

export interface Zone {
	_id: string;
	name: string;
	description?: string;
	area: {
		type: "Polygon";
		coordinates: number[][][];
	};
	deliveryDays: number[];
	color: string;
	areaKm2?: number;
	active: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface ZoneInput {
	name: string;
	description?: string;
	area: {
		type: "Polygon";
		coordinates: number[][][];
	};
	deliveryDays: number[];
	color?: string;
	active: boolean;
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
	deliveryAddress?: DeliveryAddress;
	address?: DeliveryAddress;
	zone_id?: string | { _id: string; name?: string };
	delivery?: DeliveryInfo;
	shipping?: DeliveryInfo;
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
	kits?: { quantity: number; components: OrderLineInput[] }[];
	coupon?: string;
	payment_method?: PaymentMethod;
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
	availabilityWindows?: AvailabilityWindow[];
	scheduledVisitAt?: string;
	message: string;
	status: InquiryStatus;
	notes: string;
	attachments?: InquiryAttachment[];
	createdAt: string;
	updatedAt: string;
}

export interface AvailabilityWindow {
	date: string;
	timeFrom: string;
	timeTo: string;
}

export interface InquiryAttachment {
	displayName: string;
	bytes: number;
	mimeType: string;
	resourceType: "image" | "raw";
	format?: string;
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
	availabilityWindows?: AvailabilityWindow[];
	message: string;
	website?: string;
	attachments?: File[];
}

export interface CreateInquiryResponse {
	message: string;
	id: string;
}
