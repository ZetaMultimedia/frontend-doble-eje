import type { Currency, Product } from "@/api/types";

export function formatPrice(price: number, currency: Currency) {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency,
		maximumFractionDigits: price % 1 === 0 ? 0 : 2,
	}).format(price);
}

// category_id comes populated ({ _id, name }) in GET responses.
export function productCategoryId(product: Product) {
	const category = product.category_id;
	if (!category) return "";
	return typeof category === "object" ? category._id : category;
}

export function productCategoryName(product: Product) {
	const category = product.category_id;
	return category && typeof category === "object" ? category.name : null;
}

export function productSubcategoryName(product: Product) {
	const category = product.subcategory_id;
	return category && typeof category === "object" ? category.name : null;
}
