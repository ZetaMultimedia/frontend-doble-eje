import { Spinner } from "react-bootstrap";

export function SessionLoader() {
	return (
		<div className="d-flex justify-content-center align-items-center py-5">
			<Spinner animation="border" role="status">
				<span className="visually-hidden">Verificando sesión…</span>
			</Spinner>
		</div>
	);
}
