import { useQueries } from "@tanstack/react-query";
import { ApiError } from "@/api/errors";
import { queryKeys } from "@/api/queryKeys";
import { productsService } from "@/api/services/products.service";
import type { Currency, Product } from "@/api/types";
import { useCartStore, type CartKitLine, type CartLine, type CartProductLine } from "@/store/cart.store";

// Problems shown next to a line. The ones marked "blocking" stop the checkout.
export type CartIssue =
	| { kind: "unavailable" } // blocking: deleted or deactivated product
	| { kind: "out-of-stock" } // blocking
	| { kind: "not-enough-stock"; available: number } // blocking
	| { kind: "mixed-currency" } // blocking: a kit with ARS and USD components
	| { kind: "price-changed"; from: number; to: number; currency: Currency }; // warning only

export interface CartComponentDetail {
	productId: string;
	quantity: number;
	product?: Product;
}

export interface CartLineDetail {
	line: CartLine;
	// The product of a product line (undefined while loading or if it is gone).
	product?: Product;
	components: CartComponentDetail[];
	unitPrice?: number;
	subtotal?: number;
	currency?: Currency;
	// Most units of this line the current stock allows.
	maxQuantity?: number;
	issues: CartIssue[];
}

export interface CartTotals {
	currency: Currency;
	subtotal: number;
	// TODO (35 - endpoint/coupons): percentage discount of the applied coupon.
	discount: number;
	total: number;
}

const BLOCKING: CartIssue["kind"][] = ["unavailable", "out-of-stock", "not-enough-stock", "mixed-currency"];

export const isBlocking = (issue: CartIssue) => BLOCKING.includes(issue.kind);

function productIdsOf(line: CartLine) {
	return line.type === "product" ? [line.productId] : line.components.map((part) => part.productId);
}

// A missing product (404) or a malformed id (400) is "unavailable", not an error.
function isGone(error: unknown) {
	return error instanceof ApiError && (error.status === 404 || error.status === 400);
}

// Joins the cart (ids and quantities) with the current products from the API.
// The backend recalculates everything again when the order is created.
export function useCartDetails() {
	const lines = useCartStore((state) => state.lines);
	const ids = [...new Set(lines.flatMap(productIdsOf))];

	const results = useQueries({
		queries: ids.map((id) => ({
			queryKey: queryKeys.products.detail(id),
			queryFn: ({ signal }: { signal: AbortSignal }) => productsService.getById(id, signal),
			retry: (failureCount: number, error: unknown) =>
				!isGone(error) && !(error instanceof ApiError && error.status < 500) && failureCount < 2,
		})),
	});

	const byId = new Map<string, Product | null>();
	let isLoading = false;
	let failed = false;
	ids.forEach((id, index) => {
		const result = results[index];
		if (!result) return;
		if (result.data) byId.set(id, result.data);
		else if (result.isError && isGone(result.error)) byId.set(id, null);
		else if (result.isError) failed = true;
		else isLoading = true;
	});

	// Units needed of each product across all lines (a product can be in a kit too).
	const needed = new Map<string, number>();
	for (const line of lines) {
		if (line.type === "product") {
			needed.set(line.productId, (needed.get(line.productId) ?? 0) + line.quantity);
		} else {
			for (const part of line.components) {
				needed.set(part.productId, (needed.get(part.productId) ?? 0) + part.quantity * line.quantity);
			}
		}
	}

	const stockIssue = (product: Product): CartIssue | null => {
		if (product.stock <= 0) return { kind: "out-of-stock" };
		if ((needed.get(product._id) ?? 0) > product.stock) {
			return { kind: "not-enough-stock", available: product.stock };
		}
		return null;
	};

	const details: CartLineDetail[] = lines.map((line) =>
		line.type === "product" ? productDetail(line, byId, stockIssue) : kitDetail(line, byId, stockIssue),
	);

	const totals = new Map<Currency, CartTotals>();
	for (const detail of details) {
		if (detail.subtotal === undefined || !detail.currency) continue;
		if (detail.issues.some((issue) => issue.kind === "unavailable" || issue.kind === "out-of-stock")) continue;
		const entry = totals.get(detail.currency) ?? {
			currency: detail.currency,
			subtotal: 0,
			discount: 0,
			total: 0,
		};
		entry.subtotal += detail.subtotal;
		entry.total = entry.subtotal - entry.discount;
		totals.set(detail.currency, entry);
	}

	const hasBlockingIssues = details.some((detail) => detail.issues.some(isBlocking));

	return {
		lines: details,
		totals: [...totals.values()],
		isLoading,
		isError: failed,
		retry: () => results.forEach((result) => result.isError && void result.refetch()),
		hasBlockingIssues,
		canCheckout: lines.length > 0 && !isLoading && !failed && !hasBlockingIssues,
	};
}

function productDetail(
	line: CartProductLine,
	byId: Map<string, Product | null>,
	stockIssue: (product: Product) => CartIssue | null,
): CartLineDetail {
	const product = byId.get(line.productId);
	const detail: CartLineDetail = { line, components: [], issues: [] };
	if (product === undefined) return detail;
	if (product === null || !product.active) {
		detail.issues.push({ kind: "unavailable" });
		return detail;
	}

	detail.product = product;
	detail.unitPrice = product.price;
	detail.currency = product.currency;
	detail.subtotal = product.price * line.quantity;
	detail.maxQuantity = Math.max(product.stock, 0);

	const stock = stockIssue(product);
	if (stock) detail.issues.push(stock);
	if (
		line.addedPrice !== undefined &&
		(line.addedPrice !== product.price ||
			(line.addedCurrency !== undefined && line.addedCurrency !== product.currency))
	) {
		detail.issues.push({
			kind: "price-changed",
			from: line.addedPrice,
			to: product.price,
			currency: product.currency,
		});
	}
	return detail;
}

function kitDetail(
	line: CartKitLine,
	byId: Map<string, Product | null>,
	stockIssue: (product: Product) => CartIssue | null,
): CartLineDetail {
	const components = line.components.map((part) => ({
		...part,
		product: byId.get(part.productId) ?? undefined,
	}));
	const detail: CartLineDetail = { line, components, issues: [] };
	if (line.components.some((part) => !byId.has(part.productId))) return detail;

	const parts: { quantity: number; product: Product }[] = [];
	for (const part of line.components) {
		const product = byId.get(part.productId);
		if (!product || !product.active) {
			detail.issues.push({ kind: "unavailable" });
			return detail;
		}
		parts.push({ quantity: part.quantity, product });
	}

	const currencies = new Set(parts.map(({ product }) => product.currency));
	if (currencies.size !== 1) {
		detail.issues.push({ kind: "mixed-currency" });
		return detail;
	}

	detail.currency = [...currencies][0];
	detail.unitPrice = parts.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
	detail.subtotal = detail.unitPrice * line.quantity;
	detail.maxQuantity = Math.min(...parts.map(({ product, quantity }) => Math.floor(product.stock / quantity)));

	for (const { product } of parts) {
		const stock = stockIssue(product);
		if (stock) {
			detail.issues.push(stock.kind === "not-enough-stock" ? { ...stock, available: detail.maxQuantity } : stock);
			break;
		}
	}
	return detail;
}
