// Single source of truth for the app URLs. Use these constants in links and
// redirects instead of hardcoding strings.
export const PATHS = {
	home: "/",
	catalog: "/catalogo",
	kit: "/kit",
	productDetail: "/productos/:id",
	about: "/nosotros",
	contact: "/contacto",
	cart: "/carrito",
	favorites: "/favoritos",
	login: "/login",
	register: "/registro",
	purchases: "/mis-compras",
	account: "/cuenta",
	notifications: "/notificaciones",
	checkout: "/checkout",
	admin: "/admin",
	adminCatalog: "/admin/catalogo",
	adminDistributions: "/admin/distribuciones",
	adminMetrics: "/admin/metricas",
	adminOrders: "/admin/pedidos",
	adminPayments: "/admin/pagos",
	adminPromotions: "/admin/promociones",
	adminInquiries: "/admin/consultas",
	adminUsers: "/admin/users",
	adminFeatureAccess: "/admin/accesos",
	adminKitCompatibility: "/admin/compatibilidades",
	adminMaintenance: "/admin/mantenimiento",
} as const;

export function productDetailPath(id: string) {
	return PATHS.productDetail.replace(":id", encodeURIComponent(id));
}

// Catalog filtered by a text query. The parameter name matches the backend
// (GET /products?search=), so the catalog page can read it with useSearchParams.
export function catalogSearchPath(query: string) {
	const params = new URLSearchParams({ search: query });
	return `${PATHS.catalog}?${params.toString()}`;
}

// "Mis compras" with one order open (after the checkout, for example).
export function purchaseDetailPath(orderId: string) {
	const params = new URLSearchParams({ pedido: orderId });
	return `${PATHS.purchases}?${params.toString()}`;
}
