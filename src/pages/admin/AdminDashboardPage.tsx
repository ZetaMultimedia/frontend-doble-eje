import { Card, Col, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";
import { useIsMasterAdmin } from "@/store/auth.store";
import "./AdminDashboardPage.css";

const shortcuts = [
	{
		number: "01",
		title: "Catálogo",
		description: "Actualizá productos y categorías de la tienda.",
		to: PATHS.adminCatalog,
		icon: "▦",
	},
	{
		number: "02",
		title: "Distribuciones",
		description: "Accedé a la gestión de distribuciones.",
		to: PATHS.adminDistributions,
		icon: "⇄",
	},
	{
		number: "03",
		title: "Métricas",
		description: "Consultá el espacio de análisis del negocio.",
		to: PATHS.adminMetrics,
		icon: "↗",
	},
	{
		number: "04",
		title: "Pedidos",
		description: "Revisá ventas y pedidos recibidos.",
		to: PATHS.adminOrders,
		icon: "▤",
	},
	{
		number: "05",
		title: "Pagos",
		description: "Revisá comprobantes y confirmá cobros.",
		to: PATHS.adminPayments,
		icon: "$",
	},
	{
		number: "06",
		title: "Promociones",
		description: "Administrá cupones y campañas activas.",
		to: PATHS.adminPromotions,
		icon: "%",
	},
	{
		number: "07",
		title: "Consultas",
		description: "Revisá mensajes y solicitudes de contacto.",
		to: PATHS.adminInquiries,
		icon: "✉",
	},
];

export function AdminDashboardPage() {
	const isMasterAdmin = useIsMasterAdmin();

	return (
		<div className="admin-dashboard">
			<div className="admin-dashboard__eyebrow">
				<span /> ESPACIO DE TRABAJO
			</div>
			<div className="admin-dashboard__intro">
				<div>
					<h1>Panel de administración</h1>
					<p>Todo lo que necesitás para operar Doble Eje, en un solo lugar.</p>
				</div>
				<div className="admin-dashboard__date">
					<span>ACCESO</span>
					<strong>GESTIÓN INTERNA</strong>
				</div>
			</div>

			<section aria-labelledby="admin-shortcuts-title">
				<div className="admin-dashboard__section-heading">
					<div>
						<span className="admin-dashboard__section-kicker">IR A</span>
						<h2 id="admin-shortcuts-title">Accesos rápidos</h2>
					</div>
					<span className="admin-dashboard__section-count">0{shortcuts.length + Number(isMasterAdmin)} SECCIONES</span>
				</div>

				<Row className="g-3">
					{shortcuts.map((shortcut) => (
						<Col key={shortcut.to} xs={12} sm={6} xl={4}>
							<Link to={shortcut.to} className="admin-shortcut">
								<Card className="admin-shortcut__card h-100">
									<Card.Body>
										<div className="admin-shortcut__top">
											<span className="admin-shortcut__number">{shortcut.number}</span>
											<span className="admin-shortcut__icon" aria-hidden="true">{shortcut.icon}</span>
										</div>
										<div className="admin-shortcut__bottom">
											<div>
												<h3>{shortcut.title}</h3>
												<p>{shortcut.description}</p>
											</div>
											<span className="admin-shortcut__arrow" aria-hidden="true">↗</span>
										</div>
									</Card.Body>
								</Card>
							</Link>
						</Col>
					))}
					{isMasterAdmin && (
						<Col xs={12} sm={6} xl={4}>
							<Link to={PATHS.adminUsers} className="admin-shortcut">
								<Card className="admin-shortcut__card admin-shortcut__card--master h-100">
									<Card.Body>
										<div className="admin-shortcut__top">
											<span className="admin-shortcut__number">08</span>
											<span className="admin-shortcut__icon" aria-hidden="true">◎</span>
										</div>
										<div className="admin-shortcut__bottom">
											<div>
												<h3>Usuarios</h3>
												<p>Gestioná cuentas y accesos de la plataforma.</p>
											</div>
											<span className="admin-shortcut__arrow" aria-hidden="true">↗</span>
										</div>
									</Card.Body>
								</Card>
							</Link>
						</Col>
					)}
				</Row>
			</section>

			<div className="admin-dashboard__notice">
				<span className="admin-dashboard__notice-mark" aria-hidden="true">i</span>
				<p>
					El rol de tu cuenta organiza lo que ves en este panel. <strong>Los permisos reales se validan en el servidor.</strong>
				</p>
			</div>
		</div>
	);
}
