import { useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { kitsService, normalizeCompatibility, type KitValidationInput } from "../services/kits.service";

export function useKitCompatibility(productId: string | undefined, kitId?: string) {
	return useQuery({
		queryKey: [...queryKeys.kits.compatibility(productId ?? ""), kitId ?? ""],
		queryFn: ({ signal }) => kitsService.compatibility(productId!, kitId, signal).then(normalizeCompatibility),
		enabled: Boolean(productId),
	});
}

export function useValidateKit() {
	return useMutation({
		mutationFn: (input: KitValidationInput) => kitsService.validate(input),
	});
}
