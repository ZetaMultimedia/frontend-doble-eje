import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";

export function ForbiddenPage() {
	return (
		<Container className="py-5 text-center">
			<h1 className="display-4">403</h1>
			<p className="lead">No tenés permisos para ver esta página.</p>
			<Link to={PATHS.home} className="btn btn-primary">
				Volver al inicio
			</Link>
		</Container>
	);
}
