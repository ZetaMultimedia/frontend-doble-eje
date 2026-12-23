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
		const response = await apiFetch<AdminUser | { data: AdminUser }>("/users", {
			method: "POST",
			body: {
				firstName: input.name,
				lastName: input.lastname,
				email: input.email,
				password: input.password,
				role: input.role,
				isActive: input.active,
			},
		});
		return "data" in response ? response.data : response;
	},
	update: async (id: string, changes: UpdateUserInput) => {
		const body = {
			...(changes.name !== undefined && { firstName: changes.name }),
			...(changes.lastname !== undefined && { lastName: changes.lastname }),
			...(changes.email !== undefined && { email: changes.email }),
			...(changes.role !== undefined && { role: changes.role }),
			...(changes.active !== undefined && { isActive: changes.active }),
		};
		const response = await apiFetch<AdminUser | { data: AdminUser }>(
			`/users/${encodeURIComponent(id)}`,
			{ method: "PATCH", body },
		);
		return "data" in response ? response.data : response;
	},
	remove: (id: string) =>
		apiFetch<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
