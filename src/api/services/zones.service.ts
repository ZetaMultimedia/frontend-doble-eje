import { apiFetch } from "../client";
import type { Zone, ZoneInput } from "../types";

// Admin / Master Admin only. The backend enforces the role on every operation.
export const zonesService = {
	list: (signal?: AbortSignal) => apiFetch<Zone[]>("/zones", { signal }),
	create: (input: ZoneInput) => apiFetch<Zone>("/zones", { method: "POST", body: input }),
	update: (id: string, changes: Partial<ZoneInput>) =>
		apiFetch<Zone>(`/zones/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	remove: (id: string, password: string) =>
		apiFetch<{ message: string }>(`/zones/${encodeURIComponent(id)}`, {
			method: "DELETE",
			body: { password },
		}),
};
