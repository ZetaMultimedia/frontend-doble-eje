import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { ordersService } from "../services/orders.service";
import type {
	ManualOrderInput,
	NewOrderInput,
	OrderStatus,
	PaymentReviewInput,
} from "../types";
export function useMyOrders() {
	return useQuery({
		queryKey: queryKeys.orders.mine,
		queryFn: ({ signal }) => ordersService.listMine(signal),
		refetchInterval: 10_000,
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

export function useCancelOrder() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => ordersService.cancel(id),
		onSuccess: (order) => {
			queryClient.setQueryData(queryKeys.orders.detail(order._id), order);
			return Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
				queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
			]);
		},
	});
}

export function useUpdatePaymentStatus() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }: { id: string; input: PaymentReviewInput }) =>
			ordersService.updatePayment(id, input),
		onSuccess: (order) => {
			queryClient.setQueryData(queryKeys.orders.detail(order._id), order);
			return Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
				queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
			]);
		},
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
// Retirar el comprobante puede pasar el pago de "comprobante enviado" a pendiente,
// así que el pedido se refresca igual que después de una subida.
export function useDeleteReceipt() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => ordersService.deleteReceipt(id),
		onSuccess: (order) => {
			queryClient.setQueryData(queryKeys.orders.detail(order._id), order);
			return queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
		},
	});
}

// El archivo del comprobante como URL temporal del navegador. Es un documento de pago,
// así que no se guarda en la caché al cerrar el visor y la URL se libera.
export function useReceiptFile(id: string | undefined) {
	const query = useQuery({
		queryKey: queryKeys.orders.receipt(id ?? ""),
		queryFn: async ({ signal }) => {
			const blob = await ordersService.getReceiptFile(id!, signal);
			return { url: URL.createObjectURL(blob), mime: blob.type };
		},
		enabled: Boolean(id),
		staleTime: Infinity,
		gcTime: 0,
		retry: false,
		refetchOnWindowFocus: false,
	});

	const url = query.data?.url;
	useEffect(
		() => () => {
			if (url) URL.revokeObjectURL(url);
		},
		[url],
	);
	return query;
}
