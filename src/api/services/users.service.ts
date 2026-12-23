import { apiFetch } from "../client";
import type {
	AdminUser,
	CreateUserInput,
	Paginated,
	UpdateUserInput,
	UserRole,
	UserListParams,
} from "../types";

interface BackendUser {
	_id?: string;
	id?: string;
	firstName?: string;
	lastName?: string;
	name?: string;
	lastname?: string;
	email: string;
	role: UserRole;
	isActive?: boolean;
	active?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

interface BackendUserList {
	users?: BackendUser[];
	pagination?: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
}

function normalizeUser(user: BackendUser): AdminUser {
	const id = user._id ?? user.id ?? "";
	return {
		id,
		_id: user._id ?? id,
		name: user.firstName ?? user.name ?? "",
		lastname: user.lastName ?? user.lastname ?? "",
		email: user.email,
		role: user.role,
		active: user.isActive ?? user.active ?? false,
		featured: false,
		hidden: false,
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
	};
}

export const usersService = {
	list: async (params: UserListParams = {}, signal?: AbortSignal): Promise<Paginated<AdminUser>> => {
		const response = await apiFetch<BackendUserList>("/users", { query: { ...params }, signal });
		const pagination = response.pagination ?? {
			page: params.page ?? 1,
			limit: params.limit ?? 10,
			total: response.users?.length ?? 0,
			totalPages: response.users?.length ? 1 : 0,
		};
		return {
			items: (response.users ?? []).map(normalizeUser),
			...pagination,
		};
	},
	getById: async (id: string, signal?: AbortSignal) =>
		normalizeUser(await apiFetch<BackendUser>(`/users/${encodeURIComponent(id)}`, { signal })),
	create: async (input: CreateUserInput) => {
		const response = await apiFetch<BackendUser | { data: BackendUser }>("/users", {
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
		return normalizeUser("data" in response ? response.data : response);
	},
	update: async (id: string, changes: UpdateUserInput) => {
		const body = {
			...(changes.name !== undefined && { firstName: changes.name }),
			...(changes.lastname !== undefined && { lastName: changes.lastname }),
			...(changes.email !== undefined && { email: changes.email }),
			...(changes.role !== undefined && { role: changes.role }),
			...(changes.active !== undefined && { isActive: changes.active }),
		};
		const response = await apiFetch<BackendUser | { data: BackendUser }>(
			`/users/${encodeURIComponent(id)}`,
			{ method: "PATCH", body },
		);
		return normalizeUser("data" in response ? response.data : response);
	},
	resetPassword: (id: string) =>
		apiFetch<{ message: string }>(`/users/${encodeURIComponent(id)}/password-reset`, { method: "POST", body: {} }),
	remove: (id: string) =>
		apiFetch<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
