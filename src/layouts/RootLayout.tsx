import { useEffect } from "react";
import { Container } from "react-bootstrap";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { AppNavbar } from "@/components/navbar";
import { useAuthStore } from "@/store/auth.store";

// Common layout for every page. The session is checked once when the app
// loads, so reloading the page keeps the user logged in.
export function RootLayout() {
	const checkSession = useAuthStore((state) => state.checkSession);

	useEffect(() => {
		void checkSession();
	}, [checkSession]);

	return (
		<div className="d-flex flex-column min-vh-100">
			<AppNavbar />

			<main className="flex-grow-1">
				<Outlet />
			</main>

			{/* TODO (10 - feat/footer): replace with <Footer /> */}
			<footer className="border-top">
				<Container className="py-3 small text-body-secondary">
					© Doble Eje
				</Container>
			</footer>

			<ScrollRestoration />
		</div>
	);
}
