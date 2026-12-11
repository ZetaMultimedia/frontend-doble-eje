import { create } from "zustand";
import { setUnauthorizedHandler } from "@/api/client";
import { ApiError } from "@/api/errors";
import { authService, type RegisterInput } from "@/api/services/auth.service";
import type { AuthUser, UserRole } from "@/api/types";

export type { AuthUser, UserRole } from "@/api/types";
export type { RegisterInput } from "@/api/services/auth.service";

// Kept so code written against the first version keeps working; new code
// should use ApiError from "@/api/errors".
export { ApiError as AuthRequestError };

// idle: the session was not checked yet.
// checking: GET /auth/me is in flight.
export type AuthStatus = "idle" | "checking" | "authenticated" | "anonymous";

interface AuthState {
	user: AuthUser | null;
	status: AuthStatus;
	checkSession: () => Promise<void>;
	setUser: (user: AuthUser) => void;
	register: (input: RegisterInput) => Promise<AuthUser>;
	logout: () => Promise<void>;
	clearSession: () => void;
}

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
			set({ user: await authService.me(), status: "authenticated" });
		} catch {
			set({ user: null, status: "anonymous" });
		}
	},
	// Call it after a successful login or register with the user from the response.
	setUser: (user) => set({ user, status: "authenticated" }),
	// The backend creates the account with role CLIENT and leaves the session
	// started (cookie), so the user is logged in right away. Throws ApiError.
	register: async (input) => {
		const user = await authService.register(input);
		set({ user, status: "authenticated" });
		return user;
	},
	logout: async () => {
		try {
			await authService.logout();
		} finally {
			set({ user: null, status: "anonymous" });
		}
	},
	clearSession: () => set({ user: null, status: "anonymous" }),
}));

// Any request that answers 401 means the session expired: forget the user.
// ProtectedRoute then sends them to the login and back after logging in.
setUnauthorizedHandler(() => {
	if (useAuthStore.getState().user) useAuthStore.getState().clearSession();
});
