import { useLocation, useNavigate, type Location } from "react-router-dom";
import { PATHS } from "./paths";

export interface RedirectState {
	from?: string;
}

// Where ProtectedRoute wanted to go before sending the user to the login.
export function getRedirectTarget(location: Location): string {
	const from = (location.state as RedirectState | null)?.from;
	// Only internal paths, never an external URL.
	if (from && from.startsWith("/") && !from.startsWith("//")) return from;
	return PATHS.home;
}

// Use it in the Login (and Register) page after a successful login:
//   const login = useAuthStore((state) => state.login);
//   const redirectAfterLogin = useRedirectAfterLogin();
//   await login({ email, password }); redirectAfterLogin();
export function useRedirectAfterLogin() {
	const location = useLocation();
	const navigate = useNavigate();
	return () => navigate(getRedirectTarget(location), { replace: true });
}
