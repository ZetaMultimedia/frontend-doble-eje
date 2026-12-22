import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { zonesService } from "../services/zones.service";
import type { ZoneInput } from "../types";

export function useZones() {
	return useQuery({
		queryKey: queryKeys.zones.list,
		queryFn: ({ signal }) => zonesService.list(signal),
	});
}

function useInvalidateZones() {
	const client = useQueryClient();
	return () => Promise.all([
		client.invalidateQueries({ queryKey: queryKeys.zones.all }),
		client.invalidateQueries({ queryKey: queryKeys.orders.all }),
		client.invalidateQueries({ queryKey: queryKeys.shipping.all }),
	]);
}

export function useCreateZone() {
	const invalidate = useInvalidateZones();
	return useMutation({ mutationFn: (input: ZoneInput) => zonesService.create(input), onSuccess: invalidate });
}

export function useUpdateZone() {
	const invalidate = useInvalidateZones();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: Partial<ZoneInput> }) =>
			zonesService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useDeleteZone() {
	const invalidate = useInvalidateZones();
	return useMutation({
		mutationFn: ({ id, password }: { id: string; password: string }) => zonesService.remove(id, password),
		onSuccess: invalidate,
	});
}
