import { apiFetch } from "../client";
import type {
	AdminUser,
	CreateUserInput,
	Paginated,
	UpdateUserInput,
	UserListParams,
	UserRole,
} from "../types";

// The backend (04 - endpoint/users) names the fields firstName, lastName and
// isActive and answers lists as { users, pagination }. The panel uses the
// same names as the session (name, lastname, active), so they are mapped here.
interface BackendUser {
	_id: string;
	firstName?: string;
	lastName?: string;
	email: string;
	role: UserRole;
	isActive?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

interface BackendUserList {
	users: BackendUser[];
	pagination: { page: number; limit: number; total: number; totalPages: number };
}

const toAdminUser = (user: BackendUser): AdminUser => ({
	id: user._id,
	_id: user._id,
	name: user.firstName ?? "",
	lastname: user.lastName ?? "",
	email: user.email,
	role: user.role,
	active: user.isActive ?? true,
	createdAt: user.createdAt,
	updatedAt: user.updatedAt,
});

const unwrap = (response: BackendUser | { data: BackendUser }) =>
	toAdminUser("data" in response ? response.data : response);

function toBackendInput(input: Partial<CreateUserInput>) {
	return {
		...(input.name !== undefined && { firstName: input.name }),
		...(input.lastname !== undefined && { lastName: input.lastname }),
		...(input.email !== undefined && { email: input.email }),
		...(input.password !== undefined && { password: input.password }),
		...(input.role !== undefined && { role: input.role }),
		...(input.active !== undefined && { isActive: input.active }),
	};
}

// The backend only pages (up to 100 per page) and has no filters yet: the
// panel loads the first 100 users and filters and pages them here.
const MAX_USERS = 100;

function matches(user: AdminUser, { search, role, active }: UserListParams) {
	if (role && user.role !== role) return false;
	if (active !== undefined && user.active !== active) return false;
	if (!search) return true;
	const text = `${user.name} ${user.lastname} ${user.email}`.toLowerCase();
	return text.includes(search.trim().toLowerCase());
}

export const usersService = {
	list: async (params: UserListParams = {}, signal?: AbortSignal): Promise<Paginated<AdminUser>> => {
		const response = await apiFetch<BackendUserList>("/users", { query: { page: 1, limit: MAX_USERS }, signal });
		const users = (response.users ?? []).map(toAdminUser).filter((user) => matches(user, params));
		const limit = params.limit ?? 10;
		const totalPages = Math.ceil(users.length / limit);
		const page = Math.min(Math.max(params.page ?? 1, 1), Math.max(totalPages, 1));
		return {
			items: users.slice((page - 1) * limit, page * limit),
			page,
			limit,
			total: users.length,
			totalPages,
		};
	},
	getById: async (id: string, signal?: AbortSignal) =>
		unwrap(await apiFetch<BackendUser | { data: BackendUser }>(`/users/${encodeURIComponent(id)}`, { signal })),
	create: async (input: CreateUserInput) =>
		unwrap(
			await apiFetch<BackendUser | { data: BackendUser }>("/users", { method: "POST", body: toBackendInput(input) }),
		),
	update: async (id: string, changes: UpdateUserInput) =>
		unwrap(
			await apiFetch<BackendUser | { data: BackendUser }>(`/users/${encodeURIComponent(id)}`, {
				method: "PATCH",
				body: toBackendInput(changes),
			}),
		),
	remove: (id: string) => apiFetch<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
