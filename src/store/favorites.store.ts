import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_KEYS } from "@/utils/storage";

interface FavoritesState {
	productIds: string[];
	toggle: (productId: string) => void;
	clear: () => void;
}

export const useFavoritesStore = create<FavoritesState>()(
	persist(
		(set) => ({
			productIds: [],
			toggle: (productId) =>
				set((state) => ({
					productIds: state.productIds.includes(productId)
						? state.productIds.filter((id) => id !== productId)
						: [...state.productIds, productId],
				})),
			clear: () => set({ productIds: [] }),
		}),
		{
			name: STORAGE_KEYS.favorites,
			version: 1,
			partialize: (state) => ({ productIds: state.productIds }),
		},
	),
);
