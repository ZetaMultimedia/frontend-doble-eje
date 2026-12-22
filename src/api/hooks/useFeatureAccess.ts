import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { featureAccessService } from "../services/featureAccess.service";
import type { FeatureAvailability, UserRole } from "../types";

export function useFeatureAccess() {
	return useQuery({
		queryKey: queryKeys.featureAccess.list,
		queryFn: ({ signal }) => featureAccessService.list(signal),
	});
}

export function useUpdateFeatureAccess() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			featureKey,
			availability,
			permissions,
		}: {
			featureKey: string;
			availability: FeatureAvailability;
			permissions: Partial<Record<UserRole, string[]>>;
		}) => featureAccessService.update(featureKey, { availability, permissions }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.featureAccess.all }),
	});
}
