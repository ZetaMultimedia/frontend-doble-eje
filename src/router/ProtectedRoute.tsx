import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ForbiddenPage } from "@/pages/ForbiddenPage";
import {
	hasRole,
	selectIsSessionLoading,
	selectUser,
	useAuthStore,
	type UserRole,
} from "@/store/auth.store";
import { PATHS } from "./paths";
import { getRedirectTarget, type RedirectState } from "./redirect";
import { SessionLoader } from "./SessionLoader";

interface ProtectedRouteProps {
	// Without roles, any logged-in user can enter.
	roles?: UserRole[];
}

// The role only changes what the UI shows. The backend validates permissions
// on every request anyway.
export function ProtectedRoute({ roles }: ProtectedRouteProps) {
	const user = useAuthStore(selectUser);
	const isSessionLoading = useAuthStore(selectIsSessionLoading);
	const location = useLocation();

	if (isSessionLoading) return <SessionLoader />;

	if (!user) {
		const state: RedirectState = {
			from: location.pathname + location.search + location.hash,
		};
		return <Navigate to={PATHS.login} replace state={state} />;
	}

	if (roles && !hasRole(user, roles)) return <ForbiddenPage />;

	return <Outlet />;
}

// For login and register: a user who already has a session goes back to
// where they came from (admins to the panel, the rest to home).
export function GuestRoute() {
	const user = useAuthStore(selectUser);
	const isSessionLoading = useAuthStore(selectIsSessionLoading);
	const location = useLocation();

	if (isSessionLoading) return <SessionLoader />;
	if (user) return <Navigate to={getRedirectTarget(location, user)} replace />;
	return <Outlet />;
}
