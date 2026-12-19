import { apiFetch } from "../client";
import type {
	AdminUser,
	CreateUserInput,
	Paginated,
	UpdateUserInput,
	UserListParams,
} from "../types";

export const usersService = {
	list: (params: UserListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<AdminUser>>("/users", { query: { ...params }, signal }),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<AdminUser>(`/users/${encodeURIComponent(id)}`, { signal }),
	create: async (input: CreateUserInput) => {
		const response = await apiFetch<AdminUser | { data: AdminUser }>("/users", { method: "POST", body: input });
		return "data" in response ? response.data : response;
	},
	update: async (id: string, changes: UpdateUserInput) => {
		const response = await apiFetch<AdminUser | { data: AdminUser }>(
			`/users/${encodeURIComponent(id)}`,
			{ method: "PATCH", body: changes },
		);
		return "data" in response ? response.data : response;
	},
	remove: (id: string) =>
		apiFetch<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
