import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { kitsService, type KitInput } from "../services/kits.service";

const key = ["admin", "kits"];

export function useAdminKits() {
	return useQuery({
		queryKey: key,
		queryFn: ({ signal }) => kitsService.adminList(signal),
	});
}

export function useSaveAdminKit() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }: { id?: string; input: KitInput }) =>
			id ? kitsService.adminUpdate(id, input) : kitsService.adminCreate(input),
		onSuccess: () => client.invalidateQueries({ queryKey: key }),
	});
}
