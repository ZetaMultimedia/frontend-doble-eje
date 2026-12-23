import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";
import "./NotFoundPage.css";

export function NotFoundPage() {
	return (
		<main className="not-found-page">
			<Container className="not-found-page__inner">
				<div className="not-found-page__code" aria-hidden="true">404</div>
				<div className="not-found-page__content">
					<p className="not-found-page__eyebrow">DOBLE EJE / RUTA NO ENCONTRADA</p>
					<h1>Esta página tomó otro camino.</h1>
					<p className="not-found-page__message">
						La dirección que ingresaste no existe o ya no está disponible.
					</p>
					<div className="not-found-page__actions">
						<Link to={PATHS.home} className="btn btn-primary">Volver al inicio</Link>
						<Link to={PATHS.catalog} className="btn btn-outline-secondary">Explorar catálogo</Link>
					</div>
				</div>
				<div className="not-found-page__grid" aria-hidden="true" />
			</Container>
		</main>
	);
}
