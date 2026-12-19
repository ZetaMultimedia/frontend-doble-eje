import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { shippingService, type ShippingScheduleInput } from "../services/shipping.service";

export function useShipping() {
	return useQuery({
		queryKey: queryKeys.shipping.list,
		queryFn: ({ signal }) => shippingService.list(signal),
	});
}

function useInvalidateShipping() {
	const client = useQueryClient();
	return () => Promise.all([
		client.invalidateQueries({ queryKey: queryKeys.shipping.all }),
		client.invalidateQueries({ queryKey: queryKeys.orders.all }),
	]);
}

export function useUpdateShipping() {
	const invalidate = useInvalidateShipping();
	return useMutation({
		mutationFn: ({ orderId, changes }: { orderId: string; changes: ShippingScheduleInput }) =>
			shippingService.update(orderId, changes),
		onSuccess: invalidate,
	});
}

export function useAssignShippingZone() {
	const invalidate = useInvalidateShipping();
	return useMutation({
		mutationFn: ({ orderId, zoneId }: { orderId: string; zoneId: string | null }) =>
			shippingService.assignZone(orderId, zoneId),
		onSuccess: invalidate,
	});
}
