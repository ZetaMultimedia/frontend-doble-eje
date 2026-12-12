import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
	id: string;
	name: string;
	price: number;
	quantity: number;
}

interface CartState {
	items: CartItem[];
	addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
	removeItem: (id: string) => void;
	setQuantity: (id: string, quantity: number) => void;
	clear: () => void;
}

// The cart lives in localStorage so the items survive a reload without a
// backend. The navbar reads the total quantity through selectCartCount.
export const useCartStore = create<CartState>()(
	persist(
		(set) => ({
			items: [],
			addItem: (item) =>
				set((state) => {
					const quantity = item.quantity ?? 1;
					const existing = state.items.find((i) => i.id === item.id);
					if (existing) {
						return {
							items: state.items.map((i) =>
								i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i,
							),
						};
					}
					return { items: [...state.items, { ...item, quantity }] };
				}),
			removeItem: (id) =>
				set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
			setQuantity: (id, quantity) =>
				set((state) => ({
					items:
						quantity <= 0
							? state.items.filter((i) => i.id !== id)
							: state.items.map((i) => (i.id === id ? { ...i, quantity } : i)),
				})),
			clear: () => set({ items: [] }),
		}),
		{ name: "de-cart" },
	),
);

export const selectCartCount = (state: CartState) =>
	state.items.reduce((total, item) => total + item.quantity, 0);
