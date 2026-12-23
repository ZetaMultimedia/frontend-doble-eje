import type { InquiryListParams, ProductListParams } from "./types";

// Query key convention: [resource, scope, params]. Invalidating
// `queryKeys.products.all` refreshes every products query (lists and details).
export const queryKeys = {
	auth: {
		me: ["auth", "me"] as const,
	},
	products: {
		all: ["products"] as const,
		list: (params: ProductListParams = {}) => ["products", "list", params] as const,
		topSelling: (limit = 10) => ["products", "top-selling", limit] as const,
		detail: (id: string) => ["products", "detail", id] as const,
	},
	categories: {
		all: ["categories"] as const,
		list: (includeInactive = false) => ["categories", "list", { includeInactive }] as const,
		detail: (id: string) => ["categories", "detail", id] as const,
	},
	orders: {
		all: ["orders"] as const,
		mine: ["orders", "mine"] as const,
		list: ["orders", "list"] as const,
		detail: (id: string) => ["orders", "detail", id] as const,
		receipt: (id: string) => ["orders", "receipt", id] as const,
	},
	kits: {
		compatibility: (productId: string) => ["kits", "compatibility", productId] as const,
		validation: (components: { productId: string; quantity: number }[], quantity: number) =>
			["kits", "validation", quantity, components] as const,
	},
	inquiries: {
		all: ["inquiries"] as const,
		list: (params: InquiryListParams = {}) => ["inquiries", "list", params] as const,
		detail: (id: string) => ["inquiries", "detail", id] as const,
		receipt: (id: string) => ["orders", "receipt", id] as const,
	},
	zones: {
		all: ["zones"] as const,
		list: ["zones", "list"] as const,
	},
	shipping: {
		all: ["shipping"] as const,
		list: ["shipping", "list"] as const,
	},
	users: {
		all: ["users"] as const,
		list: (params: import("./types").UserListParams = {}) => ["users", "list", params] as const,
		detail: (id: string) => ["users", "detail", id] as const,
	},
	notifications: {
		all: ["notifications"] as const,
		mine: (page = 1, limit = 20) => ["notifications", "mine", { page, limit }] as const,
	},
	featureAccess: {
		all: ["feature-access"] as const,
		list: ["feature-access", "list"] as const,
	},
};
