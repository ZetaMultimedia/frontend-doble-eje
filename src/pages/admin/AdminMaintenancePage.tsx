import { Alert, Badge, Button, Card, Col, Container, Row, Spinner } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useMaintenance } from "@/api/hooks/useMaintenance";

function formatDuration(milliseconds: number) {
	const hours = Math.floor(milliseconds / 3_600_000);
	const days = Math.floor(hours / 24);
	if (days > 0) return `${days} día${days === 1 ? "" : "s"}`;
	if (hours > 0) return `${hours} hora${hours === 1 ? "" : "s"}`;
	return "menos de una hora";
}

function elapsedSince(value: string | undefined) {
	if (!value) return "Sin ejecuciones registradas";
	const elapsed = Date.now() - new Date(value).getTime();
	return elapsed >= 0 ? `Hace ${formatDuration(elapsed)}` : "Fecha futura";
}

function errorMessage(error: unknown) {
	return error instanceof ApiError ? error.message : "No se pudo cargar el mantenimiento.";
}

export function AdminMaintenancePage() {
	const { status, orphanReport } = useMaintenance();
	const config = status.data?.config;
	const lastRun = status.data?.lastRun;
	const report = orphanReport.data;
	const loading = status.isLoading || orphanReport.isLoading;
	const error = status.error ?? orphanReport.error;

	return (
		<Container className="py-4">
			<div className="d-flex flex-column flex-md-row justify-content-between gap-3 mb-4">
				<div>
					<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
						Panel / Mantenimiento
					</p>
					<h1 className="h3 mb-2">Mantenimiento del sistema</h1>
					<p className="text-body-secondary mb-0">
						Revisá tareas automáticas, configuración segura y activos de catálogo sin referencias.
					</p>
				</div>
				<Button variant="outline-primary" onClick={() => void Promise.all([status.refetch(), orphanReport.refetch()])}>
					Actualizar información
				</Button>
			</div>

			{error && <Alert variant="danger">{errorMessage(error)}</Alert>}
			{loading && <Spinner animation="border" size="sm" role="status" className="mb-3" />}

			<Row className="g-3 mb-4">
				{[
								{ label: "Estado del mantenimiento", value: config?.enabled ? "Habilitado" : "Deshabilitado", tone: config?.enabled ? "success" : "secondary" },
					{ label: "Última ejecución", value: elapsedSince(lastRun?.completedAt) },
					{ label: "Orphans detectados", value: report?.candidates ?? "—" },
					{ label: "Eliminación automática", value: config?.deleteEnabled ? "Habilitada" : "Protegida", tone: config?.deleteEnabled ? "danger" : "success" },
				].map((card) => (
					<Col key={card.label} xs={12} sm={6} xl={3}>
						<Card className="h-100">
							<Card.Body>
								<p className="small text-body-secondary mb-1">{card.label}</p>
								<p className="h5 mb-0">
									{card.tone ? <Badge bg={card.tone}>{card.value}</Badge> : card.value}
								</p>
							</Card.Body>
						</Card>
					</Col>
				))}
			</Row>

			<Row className="g-3">
				<Col lg={6}>
					<Card className="h-100">
						<Card.Header as="h2" className="h6 mb-0">Configuración activa</Card.Header>
						<Card.Body>
							<dl className="row mb-0">
								<dt className="col-sm-6">Carpeta gestionada</dt><dd className="col-sm-6 text-break">{config?.folder ?? "—"}</dd>
								<dt className="col-sm-6">Gracia de seguridad</dt><dd className="col-sm-6">{config ? formatDuration(config.graceMs) : "—"}</dd>
								<dt className="col-sm-6">Lote máximo</dt><dd className="col-sm-6">{config?.batchSize ?? "—"} activos</dd>
								<dt className="col-sm-6">Último estado</dt><dd className="col-sm-6">{lastRun?.status ?? "Sin ejecuciones"}</dd>
							</dl>
						</Card.Body>
					</Card>
				</Col>
				<Col lg={6}>
					<Card className="h-100">
						<Card.Header as="h2" className="h6 mb-0">Preview de imágenes huérfanas</Card.Header>
						<Card.Body>
							<Row className="g-3">
								{[
									["Escaneadas", report?.scanned],
									["Con producto", report?.referenced],
									["Candidatas", report?.candidates],
									["Recientes protegidas", report?.skippedRecent],
									["Referenciadas protegidas", report?.skippedReferenced],
									["Se eliminarían", report?.wouldDelete],
								].map(([label, value]) => (
									<Col xs={6} key={label as string}>
										<p className="small text-body-secondary mb-1">{label}</p>
										<p className="h5 mb-0">{value ?? "—"}</p>
									</Col>
								))}
							</Row>
							<p className="small text-body-secondary mt-3 mb-0">
								La vista es de solo lectura. La eliminación automática continúa protegida por configuración del backend.
							</p>
						</Card.Body>
					</Card>
				</Col>
			</Row>

			{lastRun?.error && <Alert variant="warning" className="mt-3 mb-0">Último error: {lastRun.error}</Alert>}
		</Container>
	);
}
