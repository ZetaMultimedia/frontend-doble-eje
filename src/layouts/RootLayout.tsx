import { useEffect } from "react";
import { Container } from "react-bootstrap";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { AppNavbar } from "@/components/navbar";
import { PATHS } from "@/router/paths";
import { useAuthStore } from "@/store/auth.store";
import { useThemePreference } from "@/hooks/useThemePreference";
import { features } from "@/config/features";

// Common layout for every page. The session is checked once when the app
// loads, so reloading the page keeps the user logged in.
export function RootLayout() {
	const checkSession = useAuthStore((state) => state.checkSession);
	const pathname = useLocation().pathname;
	useThemePreference();
	const isHome = pathname === PATHS.home;
	const isAdminPanel = pathname === PATHS.admin || pathname.startsWith(`${PATHS.admin}/`);

	useEffect(() => {
		void checkSession();
	}, [checkSession]);

	return (
		<div className={`d-flex flex-column min-vh-100 ${isHome ? "bg-body text-body" : ""}`}>
			{!isAdminPanel && <AppNavbar />}

			<main className="flex-grow-1">
				<Outlet />
			</main>

			{!isAdminPanel && (
				<footer className="border-top">
					<Container className="py-3 small text-body-secondary">© Doble Eje</Container>
				</footer>
			)}

			{!isAdminPanel && features.chatbot && <ChatWidget />}

			<ScrollRestoration />
		</div>
	);
}
