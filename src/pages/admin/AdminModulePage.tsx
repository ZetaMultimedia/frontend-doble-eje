import { Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";

const modules = {
	distributions: {
		title: "Distribuciones",
		description: "Este espacio reúne las herramientas de distribución y operación de la tienda.",
	},
	metrics: {
		title: "Métricas",
		description: "Acá vas a poder consultar indicadores y tendencias del negocio.",
	},
} as const;

export function AdminModulePage({ section }: { section: keyof typeof modules }) {
	const module = modules[section];

	return (
		<div>
			<div className="mb-4">
				<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
					Panel / {module.title}
				</p>
				<h1 className="h2 mb-2">{module.title}</h1>
				<p className="text-body-secondary mb-0">{module.description}</p>
			</div>
			<Card className="border">
				<Card.Body className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 p-4">
					<div>
						<h2 className="h5 mb-1">Sección en preparación</h2>
						<p className="small text-body-secondary mb-0">
							La navegación ya está disponible. Este módulo se habilitará cuando su funcionalidad esté implementada.
						</p>
					</div>
					<Link to={PATHS.admin} className="btn btn-outline-primary text-nowrap">
						Volver al panel
					</Link>
				</Card.Body>
			</Card>
		</div>
	);
}
