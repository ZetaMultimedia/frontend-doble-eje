import { apiFetch } from "../client";
import type { AuthUser } from "../types";

export interface LoginInput {
	email: string;
	password: string;
	rememberMe: boolean;
}

export interface RegisterInput {
	name: string;
	lastname: string;
	email: string;
	password: string;
}

// Auth requests handle their own 401 (wrong password, visitor without session).
const own401 = { skipUnauthorizedHandler: true };

export const authService = {
	me: async (signal?: AbortSignal) =>
		(await apiFetch<{ user: AuthUser }>("/auth/me", { signal, ...own401 })).user,
	login: async (input: LoginInput) =>
		(await apiFetch<{ user: AuthUser }>("/auth/login", { method: "POST", body: input, ...own401 })).user,
	register: async (input: RegisterInput) =>
		(await apiFetch<{ user: AuthUser }>("/auth/register", { method: "POST", body: input, ...own401 }))
			.user,
	logout: () => apiFetch<void>("/auth/logout", { method: "POST", ...own401 }),
};
