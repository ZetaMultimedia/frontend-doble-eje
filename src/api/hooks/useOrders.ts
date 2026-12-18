import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { ordersService } from "../services/orders.service";
import type { ManualOrderInput, NewOrderInput, OrderStatus } from "../types";
export function useMyOrders() {
	return useQuery({
		queryKey: queryKeys.orders.mine,
		queryFn: ({ signal }) => ordersService.listMine(signal),
		refetchInterval: 30_000,
		refetchIntervalInBackground: false,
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
		refetchInterval: 30_000,
		refetchIntervalInBackground: false,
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

// Invalidating orders.all also refreshes the customer's "my orders".
export function useUpdateOrderStatus() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
			ordersService.updateStatus(id, status),
		onSettled: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
				queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
			]),
	});
}

export function useCreateManualOrder() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ManualOrderInput) => ordersService.createManual(input),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
				queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
			]),
	});
}

// The customer's own order: refreshes its detail and the lists.
export function useUploadReceipt() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, file }: { id: string; file: File }) => ordersService.uploadReceipt(id, file),
		onSuccess: (order) => {
			queryClient.setQueryData(queryKeys.orders.detail(order._id), order);
			return queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
		},
	});
}
