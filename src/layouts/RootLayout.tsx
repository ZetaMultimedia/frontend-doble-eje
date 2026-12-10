import { useEffect } from "react";
import { Container } from "react-bootstrap";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { PATHS } from "@/router/paths";
import { useAuthStore } from "@/store/auth.store";
import logo from "@/assets/brand/logo-light.svg";

// Common layout for every page. The session is checked once when the app
// loads, so reloading the page keeps the user logged in.
export function RootLayout() {
	const checkSession = useAuthStore((state) => state.checkSession);
	const isHome = useLocation().pathname === PATHS.home;

	useEffect(() => {
		void checkSession();
	}, [checkSession]);

	return (
		<div
			className={`d-flex flex-column min-vh-100 ${isHome ? "bg-body text-body" : ""}`}
			data-bs-theme={isHome ? "dark" : undefined}
		>
			{/* TODO (09 - feat/navbar): replace with <Navbar /> */}
			<header className="border-bottom">
				<Container className="py-3">
					<div className="d-flex align-items-center gap-2">
						<img src={logo} alt="" width={24} height={28} />
						<strong>
							DOBLE EJE <span className="text-brand">TOOLS</span>
						</strong>
					</div>
				</Container>
			</header>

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
