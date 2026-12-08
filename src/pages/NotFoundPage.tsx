import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";

export function NotFoundPage() {
	return (
		<Container className="py-5 text-center">
			<h1 className="display-4">404</h1>
			<p className="lead">La página que buscás no existe.</p>
			<Link to={PATHS.home} className="btn btn-primary">
				Volver al inicio
			</Link>
		</Container>
	);
}
