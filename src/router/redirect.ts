import { useLocation, useNavigate, type Location } from "react-router-dom";
import { ADMIN_ROLES, hasRole, type AuthUser } from "@/store/auth.store";
import { PATHS } from "./paths";

export interface RedirectState {
	from?: string;
}

// Where to go after logging in (or when a logged-in user opens /login):
// 1. the page ProtectedRoute wanted to open before sending them to the login;
// 2. otherwise, admins go to the admin panel and everyone else to home.
export function getRedirectTarget(location: Location, user?: AuthUser | null): string {
	const from = (location.state as RedirectState | null)?.from;
	// Only internal paths, never an external URL.
	if (from && from.startsWith("/") && !from.startsWith("//")) return from;
	if (hasRole(user ?? null, ADMIN_ROLES)) return PATHS.admin;
	return PATHS.home;
}

// Use it in the Login (and Register) page after a successful login:
//   const login = useAuthStore((state) => state.login);
//   const redirectAfterLogin = useRedirectAfterLogin();
//   const user = await login({ email, password }); redirectAfterLogin(user);
export function useRedirectAfterLogin() {
	const location = useLocation();
	const navigate = useNavigate();
	return (user?: AuthUser | null) =>
		navigate(getRedirectTarget(location, user), { replace: true });
}
