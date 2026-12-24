import { useState } from "react";
import { Button, Offcanvas } from "react-bootstrap";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { PATHS } from "@/router/paths";
import { OPERATIONAL_ROLES, useAuthStore, useCurrentUser, useIsMasterAdmin } from "@/store/auth.store";
import type { UserRole } from "@/store/auth.store";
import badgeLight from "@/assets/brand/badge-light.png";
import "./AdminLayout.css";

type AdminNavItem = {
	label: string;
	to: string;
	icon: string;
	end?: boolean;
	masterOnly?: boolean;
	roles?: UserRole[];
};

const navigation: AdminNavItem[] = [
	{ label: "Resumen", to: PATHS.admin, icon: "⌂", end: true },
	{ label: "Catálogo", to: PATHS.adminCatalog, icon: "▦", roles: ["ADMIN", "MASTER_ADMIN"] },
	{ label: "Distribuciones", to: PATHS.adminDistributions, icon: "⇄", roles: OPERATIONAL_ROLES },
	{ label: "Métricas", to: PATHS.adminMetrics, icon: "↗", roles: ["ADMIN", "MASTER_ADMIN"] },
	{ label: "Pedidos", to: PATHS.adminOrders, icon: "▤", roles: OPERATIONAL_ROLES },
	{ label: "Pagos", to: PATHS.adminPayments, icon: "$" },
	{ label: "Promociones", to: PATHS.adminPromotions, icon: "%" },
	{ label: "Consultas", to: PATHS.adminInquiries, icon: "✉", roles: OPERATIONAL_ROLES },
	{ label: "Usuarios", to: PATHS.adminUsers, icon: "◎", masterOnly: true },
	{ label: "Accesos y funciones", to: PATHS.adminFeatureAccess, icon: "⚙", masterOnly: true },
	{ label: "Compatibilidades", to: PATHS.adminKitCompatibility, icon: "⌘" },
	{ label: "Mantenimiento", to: PATHS.adminMaintenance, icon: "✓", roles: ["ADMIN", "MASTER_ADMIN"] },
];

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
	const isMasterAdmin = useIsMasterAdmin();
	const user = useCurrentUser();

	return (
		<nav aria-label="Navegación de administración" className="admin-nav">
			<p className="admin-nav__label">GESTIÓN</p>
			{navigation
				.filter((item) => !item.masterOnly || isMasterAdmin)
				.filter((item) => !item.roles || Boolean(user && item.roles.includes(user.role)))
				.map((item) => (
					<NavLink
						key={item.to}
						to={item.to}
						end={item.end}
						onClick={onNavigate}
						className={({ isActive }) => `admin-nav__link${isActive ? " is-active" : ""}`}
					>
						<span className="admin-nav__icon" aria-hidden="true">
							{item.icon}
						</span>
						{item.label}
						<span className="admin-nav__arrow" aria-hidden="true">›</span>
					</NavLink>
				))}
		</nav>
	);
}

export function AdminLayout() {
	const [menuOpen, setMenuOpen] = useState(false);
	const user = useCurrentUser();
	const isMasterAdmin = useIsMasterAdmin();
	const logout = useAuthStore((state) => state.logout);
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const currentPage = navigation.find(
		(item) => item.to === pathname && (!item.masterOnly || isMasterAdmin),
	)?.label;
	const fullName = user ? `${user.name} ${user.lastname}`.trim() : "";
	const initials = fullName
		.split(/\s+/)
		.map((part) => part[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();
	const handleLogout = async () => {
		if (!window.confirm("¿Querés cerrar sesión?")) return;
		await logout();
		navigate(PATHS.home);
	};

	return (
		<div className="admin-shell">
			<aside className="admin-sidebar d-none d-lg-flex">
				<Link to={PATHS.admin} className="admin-brand" aria-label="Doble Eje, inicio del panel">
					<img src={badgeLight} alt="" />
					<span>
						<strong>DOBLE EJE</strong>
						<small>ADMINISTRACIÓN</small>
					</span>
				</Link>

				<NavigationLinks />

				<div className="admin-sidebar__bottom">
					<span className="admin-sidebar__role">
						{isMasterAdmin ? "MASTER ADMIN" : user?.role === "DRIVER" ? "CHOFER" : user?.role === "CONTRACTOR" ? "CONTRATISTA" : "ADMINISTRADOR"}
					</span>
					<Link to={PATHS.home} className="admin-sidebar__store-link">
						<span aria-hidden="true">↗</span> Volver a la tienda
					</Link>
					<button type="button" className="admin-sidebar__logout" onClick={() => void handleLogout()}>
						<span aria-hidden="true">⇥</span> Cerrar sesión
					</button>
				</div>
			</aside>

			<div className="admin-main">
				<header className="admin-topbar">
					<Button
						variant="outline-secondary"
						className="admin-topbar__menu d-lg-none"
						onClick={() => setMenuOpen(true)}
						aria-label="Abrir navegación del panel"
					>
						<span aria-hidden="true">☰</span>
					</Button>
					<div className="admin-topbar__breadcrumb">
						<span>Panel</span>
						<span aria-hidden="true">/</span>
						<strong>{currentPage ?? "Administración"}</strong>
					</div>
					<div className="admin-topbar__user">
						<div className="admin-topbar__avatar" aria-hidden="true">{initials}</div>
						<div className="d-none d-sm-block">
							<strong>{fullName}</strong>
							<span className="ms-2">
								{isMasterAdmin ? "Master Admin" : user?.role === "DRIVER" ? "Chofer" : user?.role === "CONTRACTOR" ? "Contratista" : "Admin"}
							</span>
						</div>
					</div>
				</header>

				<main className="admin-content">
					<Outlet />
				</main>
				<footer className="admin-footer">
					<span>DOBLE EJE <b>·</b> PANEL DE ADMINISTRACIÓN</span>
					<span>El servidor valida los permisos de cada operación.</span>
				</footer>
			</div>

			<Offcanvas show={menuOpen} onHide={() => setMenuOpen(false)} className="admin-mobile-menu">
				<Offcanvas.Header closeButton>
					<Offcanvas.Title>Administración</Offcanvas.Title>
				</Offcanvas.Header>
				<Offcanvas.Body className="d-flex flex-column">
					<NavigationLinks onNavigate={() => setMenuOpen(false)} />
					<Link to={PATHS.home} className="admin-sidebar__store-link mt-auto">
						<span aria-hidden="true">↗</span> Volver a la tienda
					</Link>
					<button type="button" className="admin-sidebar__logout mt-3" onClick={() => void handleLogout()}>
						<span aria-hidden="true">⇥</span> Cerrar sesión
					</button>
				</Offcanvas.Body>
			</Offcanvas>
		</div>
	);
}
