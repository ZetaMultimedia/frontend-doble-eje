import { create } from "zustand";
import { setUnauthorizedHandler } from "@/api/client";
import { ApiError } from "@/api/errors";
import { queryClient } from "@/api/queryClient";
import { authService, type LoginInput, type RegisterInput } from "@/api/services/auth.service";
import { useCartStore } from "@/store/cart.store";
import { useFavoritesStore } from "@/store/favorites.store";
import type { AuthUser, UserRole } from "@/api/types";

export type { AuthUser, UserRole } from "@/api/types";
export type { LoginInput, RegisterInput } from "@/api/services/auth.service";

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
	login: (input: LoginInput) => Promise<AuthUser>;
	register: (input: RegisterInput) => Promise<AuthUser>;
	logout: () => Promise<void>;
	setUser: (user: AuthUser) => void;
	clearSession: () => void;
}

export const ADMIN_ROLES: UserRole[] = ["ADMIN", "MASTER_ADMIN"];
export const OPERATIONAL_ROLES: UserRole[] = [...ADMIN_ROLES, "DRIVER", "CONTRACTOR"];

// Cached queries can hold data of the previous user (their orders, inactive
// categories for admins...), so they are dropped whenever the user changes.
function clearUserData() {
	queryClient.clear();
}

function replaceAuthenticatedUser(current: AuthUser | null, next: AuthUser) {
	if (current && current.id !== next.id) {
		useCartStore.getState().clear();
		useFavoritesStore.getState().clear();
	}
	clearUserData();
	return { user: next, status: "authenticated" as const };
}

// The session lives in an HttpOnly cookie set by the backend, so the frontend
// never reads or stores the token: it only asks /auth/me who the user is.
// The user is kept in memory only (nothing in localStorage).
export const useAuthStore = create<AuthState>()((set, get) => ({
	user: null,
	status: "idle",

	// Runs once when the app loads (RootLayout): if the cookie is still valid,
	// the user stays logged in after reloading the page.
	checkSession: async () => {
		if (get().status === "checking") return;
		set({ status: "checking" });
		try {
			set({ user: await authService.me(), status: "authenticated" });
		} catch {
			set({ user: null, status: "anonymous" });
		}
	},

	// Throws ApiError: 401 wrong email or password, 403 inactive user,
	// 429 too many attempts. The store is left as it was on error.
	login: async (input) => {
		const user = await authService.login(input);
		set((state) => replaceAuthenticatedUser(state.user, user));
		return user;
	},

	// The backend creates the account with role CLIENT and leaves the session
	// started (cookie), so the user is logged in right away. Throws ApiError.
	register: async (input) => {
		const user = await authService.register(input);
		set((state) => replaceAuthenticatedUser(state.user, user));
		return user;
	},

	// The local session is cleared even if the request fails (e.g. no
	// connection), so the user is never left half logged in. Logging out also
	// empties the cart (it is kept when the session only expires).
	logout: async () => {
		try {
			await authService.logout();
		} catch {
			// Nothing to do: the cookie expires on its own.
		} finally {
			get().clearSession();
			useCartStore.getState().clear();
			useFavoritesStore.getState().clear();
		}
	},

	setUser: (user) => set((state) => replaceAuthenticatedUser(state.user, user)),

	clearSession: () => {
		clearUserData();
		set({ user: null, status: "anonymous" });
	},
}));

// Any request that answers 401 means the session expired: forget the user.
// ProtectedRoute then sends them to the login and back after logging in.
setUnauthorizedHandler(() => {
	if (useAuthStore.getState().user) useAuthStore.getState().clearSession();
});

// ---------------------------------------------------------------------------
// Role helpers. They only decide what the UI shows: the backend checks the
// permissions on every request anyway.
// ---------------------------------------------------------------------------

export function hasRole(user: AuthUser | null, roles: readonly UserRole[]) {
	return Boolean(user && roles.includes(user.role));
}

type Selector<T> = (state: AuthState) => T;

export const selectUser: Selector<AuthUser | null> = (state) => state.user;
export const selectStatus: Selector<AuthStatus> = (state) => state.status;
// True until the first /auth/me answers: show a spinner, not "Iniciar sesión".
export const selectIsSessionLoading: Selector<boolean> = (state) =>
	state.status === "idle" || state.status === "checking";
export const selectIsAuthenticated: Selector<boolean> = (state) => state.user !== null;
export const selectIsClient: Selector<boolean> = (state) => hasRole(state.user, ["CLIENT"]);
// Admin or Master Admin (both can manage the catalog).
export const selectIsAdmin: Selector<boolean> = (state) => hasRole(state.user, ADMIN_ROLES);
export const selectIsMasterAdmin: Selector<boolean> = (state) =>
	hasRole(state.user, ["MASTER_ADMIN"]);

// Ready-made hooks for components, e.g. in the navbar:
//   const isAdmin = useIsAdmin();
//   {isAdmin && <Nav.Link href={PATHS.admin}>Administración</Nav.Link>}
export const useCurrentUser = () => useAuthStore(selectUser);
export const useIsSessionLoading = () => useAuthStore(selectIsSessionLoading);
export const useIsAuthenticated = () => useAuthStore(selectIsAuthenticated);
export const useIsClient = () => useAuthStore(selectIsClient);
export const useIsAdmin = () => useAuthStore(selectIsAdmin);
export const useIsMasterAdmin = () => useAuthStore(selectIsMasterAdmin);
