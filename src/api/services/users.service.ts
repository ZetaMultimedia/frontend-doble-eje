import { apiFetch } from "../client";
import type { AdminUserInput, AuthUser, Paginated, UserListParams } from "../types";

export const usersService = {
	list: (params: UserListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<AuthUser>>("/users", { query: { ...params }, signal }),
	create: (input: AdminUserInput) =>
		apiFetch<AuthUser>("/users", { method: "POST", body: input }),
	update: (id: string, changes: Partial<AdminUserInput>) =>
		apiFetch<AuthUser>(`/users/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	// The backend implements this as a soft delete (active: false).
	deactivate: (id: string) =>
		apiFetch<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
