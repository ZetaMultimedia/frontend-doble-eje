import { apiFetch } from "../client";
import type { FeatureAccess, FeatureAccessListResponse, FeatureAvailability, UserRole } from "../types";

export const featureAccessService = {
	list: async (signal?: AbortSignal) => {
		const response = await apiFetch<FeatureAccessListResponse>("/features", { signal });
		return response.features;
	},
	update: (featureKey: string, input: { availability: FeatureAvailability; permissions: Partial<Record<UserRole, string[]>> }) =>
		apiFetch<{ feature: FeatureAccess }>(`/features/${encodeURIComponent(featureKey)}`, {
			method: "PATCH",
			body: input,
		}),
};
