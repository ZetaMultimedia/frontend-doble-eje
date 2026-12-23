import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Currency } from "@/api/types";
import { migrateStorageKey, STORAGE_KEYS } from "@/utils/storage";

// The cart is kept in localStorage so it survives a reload. Only ids,
// quantities and the composition of kits are stored: prices and stock are
// always asked to the API (useCartDetails). `addedPrice` is the price the
// customer saw when adding the item, used only to warn if it changed; it is
// never used to charge.

export interface CartProductLine {
	id: string;
	type: "product";
	productId: string;
	quantity: number;
	addedPrice?: number;
	addedCurrency?: Currency;
}

export interface CartKitComponent {
	productId: string;
	quantity: number;
	addedPrice?: number;
}

export interface CartKitLine {
	id: string;
	type: "kit";
	name: string;
	components: CartKitComponent[];
	quantity: number;
	kit_id?: string;
	ruleRevision?: string;
}

export type CartLine = CartProductLine | CartKitLine;

migrateStorageKey("local", "de-cart", STORAGE_KEYS.cart);

interface AddProductOptions {
	price?: number;
	currency?: Currency;
	// Current stock: the line never goes over it.
	stock?: number;
}

interface NewKit {
	name?: string;
	components: CartKitComponent[];
	kit_id?: string;
	ruleRevision?: string;
}

interface CartState {
	lines: CartLine[];
	coupon?: string;
	// Returns how many units were really added (0 if the stock is already in the cart).
	addProduct: (productId: string, quantity?: number, options?: AddProductOptions) => number;
	// For Page/Kit: adds a custom kit as one line with its components.
	addKit: (kit: NewKit, quantity?: number) => string;
	// 0 or less removes the line. `max` caps it (current stock).
	setQuantity: (lineId: string, quantity: number, max?: number) => void;
	removeLine: (lineId: string) => void;
	// The customer saw the new price: stop warning about it.
	acceptCurrentPrice: (lineId: string, price: number, currency?: Currency) => void;
	clear: () => void;
	setCoupon: (code?: string) => void;
}

const whole = (value: number) => (Number.isFinite(value) ? Math.trunc(value) : 0);

function newKitId() {
	return `kit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useCartStore = create<CartState>()(
	persist(
		(set, get) => ({
			lines: [],
			coupon: undefined,

			addProduct: (productId, quantity = 1, { price, currency, stock } = {}) => {
				const existing = get().lines.find(
					(line): line is CartProductLine => line.type === "product" && line.productId === productId,
				);
				const current = existing?.quantity ?? 0;
				const limit = stock === undefined ? Infinity : Math.max(whole(stock), 0);
				const next = Math.min(current + Math.max(whole(quantity), 0), limit);
				const added = Math.max(next - current, 0);
				if (added === 0) return 0;

				set((state) => ({
					lines: existing
						? state.lines.map((line) =>
								line.id === existing.id
									? {
											...existing,
											quantity: next,
											addedPrice: price ?? existing.addedPrice,
											addedCurrency: currency ?? existing.addedCurrency,
										}
									: line,
							)
						: [
								...state.lines,
								{
									id: productId,
									type: "product",
									productId,
									quantity: next,
									addedPrice: price,
									addedCurrency: currency,
								},
							],
				}));
				return added;
			},

			addKit: ({ name = "Kit personalizado", components, kit_id, ruleRevision }, quantity = 1) => {
				const id = newKitId();
				const parts = components
					.map((component) => ({ ...component, quantity: whole(component.quantity) }))
					.filter((component) => component.quantity > 0);
				if (parts.length === 0) return id;
				set((state) => ({
					lines: [
						...state.lines,
						{ id, type: "kit", name, components: parts, quantity: Math.max(whole(quantity), 1), kit_id, ruleRevision },
					],
				}));
				return id;
			},

			setQuantity: (lineId, quantity, max) => {
				const capped = max === undefined ? whole(quantity) : Math.min(whole(quantity), whole(max));
				set((state) => ({
					lines:
						capped <= 0
							? state.lines.filter((line) => line.id !== lineId)
							: state.lines.map((line) => (line.id === lineId ? { ...line, quantity: capped } : line)),
				}));
			},

			removeLine: (lineId) => set((state) => ({ lines: state.lines.filter((line) => line.id !== lineId) })),

			acceptCurrentPrice: (lineId, price, currency) =>
				set((state) => ({
					lines: state.lines.map((line) =>
						line.id === lineId && line.type === "product"
							? { ...line, addedPrice: price, addedCurrency: currency ?? line.addedCurrency }
							: line,
					),
				})),

			clear: () => set({ lines: [], coupon: undefined }),
			setCoupon: (coupon) => set({ coupon: coupon?.trim().toUpperCase() || undefined }),
		}),
		{
			name: STORAGE_KEYS.cart,
			version: 1,
			partialize: (state) => ({ lines: state.lines }),
			// Version 0 (first navbar store) kept { items: [{ id, name, price, quantity }] }.
			migrate: (persisted, version) => {
				if (version === 0) {
					const old = (persisted as { items?: { id: string; price?: number; quantity: number }[] })
						?.items;
					return {
						lines: (old ?? [])
							.filter((item) => item?.id && item.quantity > 0)
							.map(
								(item): CartProductLine => ({
									id: item.id,
									type: "product",
									productId: item.id,
									quantity: whole(item.quantity),
									addedPrice: item.price,
								}),
							),
					};
				}
				return persisted as { lines: CartLine[] };
			},
		},
	),
);

// Units in the cart (a kit counts once per kit). Used by the navbar badge.
export const selectCartCount = (state: CartState) =>
	state.lines.reduce((total, line) => total + line.quantity, 0);

// Units of a product already in the cart as a single product line.
export const selectProductQuantity = (productId: string) => (state: CartState) =>
	state.lines.find((line) => line.type === "product" && line.productId === productId)?.quantity ?? 0;
