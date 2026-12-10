// Single source of truth for the app URLs. Use these constants in links and
// redirects instead of hardcoding strings.
export const PATHS = {
	home: "/",
	catalog: "/catalogo",
	kit: "/kit",
	productDetail: "/productos/:id",
	about: "/nosotros",
	contact: "/contacto",
	login: "/login",
	register: "/registro",
	purchases: "/mis-compras",
	checkout: "/checkout",
	admin: "/admin",
	adminCatalog: "/admin/catalogo",
	adminUsers: "/admin/users",
} as const;

export function productDetailPath(id: string) {
	return PATHS.productDetail.replace(":id", encodeURIComponent(id));
}
