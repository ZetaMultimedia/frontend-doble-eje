import { create } from "zustand";

export type UserRole = "MASTER_ADMIN" | "ADMIN" | "CLIENT";

export interface AuthUser {
	id: string;
	name: string;
	lastname: string;
	email: string;
	role: UserRole;
	active: boolean;
}

// idle: the session was not checked yet.
// checking: GET /auth/me is in flight.
export type AuthStatus = "idle" | "checking" | "authenticated" | "anonymous";

interface AuthState {
	user: AuthUser | null;
	status: AuthStatus;
	checkSession: () => Promise<void>;
	setUser: (user: AuthUser) => void;
	logout: () => Promise<void>;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export const ADMIN_ROLES: UserRole[] = ["ADMIN", "MASTER_ADMIN"];

// The session lives in an HttpOnly cookie set by the backend, so the frontend
// never reads or stores the token: it only asks /auth/me who the user is.
export const useAuthStore = create<AuthState>()((set, get) => ({
	user: null,
	status: "idle",
	checkSession: async () => {
		if (get().status === "checking") return;
		set({ status: "checking" });
		try {
			const res = await fetch(`${API_URL}/auth/me`, { credentials: "include" });
			if (!res.ok) {
				set({ user: null, status: "anonymous" });
				return;
			}
			const data: { user: AuthUser } = await res.json();
			set({ user: data.user, status: "authenticated" });
		} catch {
			set({ user: null, status: "anonymous" });
		}
	},
	// Call it after a successful login or register with the user from the response.
	setUser: (user) => set({ user, status: "authenticated" }),
	logout: async () => {
		try {
			await fetch(`${API_URL}/auth/logout`, {
				method: "POST",
				credentials: "include",
			});
		} finally {
			set({ user: null, status: "anonymous" });
		}
	},
}));
