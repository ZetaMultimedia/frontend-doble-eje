import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { ordersService } from "../services/orders.service";
import type { NewOrderInput } from "../types";

export function useMyOrders() {
	return useQuery({
		queryKey: queryKeys.orders.mine,
		queryFn: ({ signal }) => ordersService.listMine(signal),
	});
}

// Admin / Master Admin only.
export function useOrders() {
	return useQuery({
		queryKey: queryKeys.orders.list,
		queryFn: ({ signal }) => ordersService.list(signal),
	});
}

export function useOrder(id: string | undefined) {
	return useQuery({
		queryKey: queryKeys.orders.detail(id ?? ""),
		queryFn: ({ signal }) => ordersService.getById(id!, signal),
		enabled: Boolean(id),
	});
}

// A new order changes the orders lists and the stock shown on products.
export function useCreateOrder() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: NewOrderInput) => ordersService.create(input),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
				queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
			]),
	});
}
