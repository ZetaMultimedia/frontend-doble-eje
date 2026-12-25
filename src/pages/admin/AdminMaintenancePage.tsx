import { Alert, Badge, Button, Card, Col, Container, Row, Spinner, Tab, Table, Tabs } from "react-bootstrap";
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

function formatDate(value: string) {
	return new Intl.DateTimeFormat("es-AR", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}

type InventoryImage = NonNullable<ReturnType<typeof useMaintenance>["inventory"]["data"]>["images"][number];

function ImagesTab({ images }: { images: InventoryImage[] }) {
	if (images.length === 0) {
		return <Alert variant="light" className="mb-0">No hay imágenes gestionadas en la carpeta de productos.</Alert>;
	}
	const groups = new Map<string, { name: string; images: InventoryImage[] }>();
	for (const image of images) {
		const key = image.product?.id ?? "orphans";
		const group = groups.get(key) ?? {
			name: image.product?.name ?? "Imágenes huérfanas",
			images: [],
		};
		group.images.push(image);
		groups.set(key, group);
	}
	return (
		<div className="d-flex flex-column gap-4">
			{[...groups.entries()].map(([key, group]) => (
				<section key={key} aria-labelledby={`image-group-${key}`}>
					<div className="d-flex align-items-center gap-2 mb-2">
						<h3 id={`image-group-${key}`} className="h6 mb-0">{group.name}</h3>
						<Badge bg={key === "orphans" ? "danger" : "secondary"}>{group.images.length}</Badge>
					</div>
					<Row className="g-3">
						{group.images.map((image) => (
							<Col key={image.publicId} xs={6} sm={4} md={3} xl={2}>
								<Card className={`h-100 ${image.orphan ? "border-danger border-2" : !image.isCloudinary ? "border-primary border-2" : ""}`}>
									{image.url ? (
										<Card.Img variant="top" src={image.url} alt={image.product ? `Imagen de ${image.product.name}` : "Imagen huérfana"} style={{ aspectRatio: "1", objectFit: "cover" }} />
									) : (
										<div className="bg-body-secondary d-flex align-items-center justify-content-center" style={{ aspectRatio: "1" }}>
											Sin vista previa
										</div>
									)}
									<Card.Body className="p-2">
										{image.orphan ? (
											<Badge bg="danger" className="mb-2">Huérfana · sin producto</Badge>
										) : image.isCloudinary ? (
											<Badge bg="success" className="mb-2">Cloudinary</Badge>
										) : (
											<Badge bg="primary" className="mb-2">URL externa</Badge>
										)}
										<p className="small mb-1 text-truncate" title={image.publicId}>{image.publicId}</p>
										<p className="small text-body-secondary mb-0">
											{image.createdAt ? formatDate(image.createdAt) : "Fecha no disponible"}
										</p>
									</Card.Body>
								</Card>
							</Col>
						))}
					</Row>
				</section>
			))}
		</div>
	);
}

function ProductsTab({ products }: { products: NonNullable<ReturnType<typeof useMaintenance>["inventory"]["data"]>["recentProducts"] }) {
	if (products.length === 0) {
		return <Alert variant="light" className="mb-0">No hay productos para mostrar.</Alert>;
	}
	return (
		<Table responsive hover className="align-middle mb-0">
			<thead>
				<tr>
					<th scope="col">Producto</th>
					<th scope="col">Última modificación</th>
					<th scope="col">Imágenes</th>
					<th scope="col">Estado</th>
				</tr>
			</thead>
			<tbody>
				{products.map((product) => (
					<tr key={product.id}>
						<td>{product.name}</td>
						<td>{formatDate(product.updatedAt)}</td>
						<td>{product.images}</td>
						<td>
							{!product.active ? <Badge bg="secondary">Inactivo</Badge> : product.hidden ? <Badge bg="warning" text="dark">Oculto</Badge> : <Badge bg="success">Activo</Badge>}
						</td>
					</tr>
				))}
			</tbody>
		</Table>
	);
}

export function AdminMaintenancePage() {
	const { status, orphanReport, inventory } = useMaintenance();
	const config = status.data?.config;
	const lastRun = status.data?.lastRun;
	const report = orphanReport.data;
	const loading = status.isLoading || orphanReport.isLoading || inventory.isLoading;
	const error = status.error ?? orphanReport.error ?? inventory.error;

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
				<Button variant="outline-primary" onClick={() => void Promise.all([status.refetch(), orphanReport.refetch(), inventory.refetch()])}>
					Actualizar información
				</Button>
			</div>

			{error && <Alert variant="danger">{errorMessage(error)}</Alert>}
			{loading && <Spinner animation="border" size="sm" role="status" className="mb-3" />}

			<Tabs defaultActiveKey="overview" id="maintenance-tabs" className="mb-4" mountOnEnter>
				<Tab eventKey="overview" title="Resumen">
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
				</Tab>
				<Tab eventKey="images" title={`Imágenes${inventory.data ? ` (${inventory.data.images.length})` : ""}`}>
					<Card>
						<Card.Header as="h2" className="h6 mb-0">Imágenes gestionadas</Card.Header>
						<Card.Body>
							<Alert variant="info" className="small">
								Las imágenes huérfanas están marcadas en rojo. Esta vista es informativa; las acciones masivas se agregarán después.
							</Alert>
							<ImagesTab images={inventory.data?.images ?? []} />
						</Card.Body>
					</Card>
				</Tab>
				<Tab eventKey="products" title="Productos">
					<Card>
						<Card.Header as="h2" className="h6 mb-0">Productos modificados recientemente</Card.Header>
						<Card.Body>
							<p className="small text-body-secondary">Ordenados por la última actualización. Esto no reemplaza un historial detallado de cambios.</p>
							<ProductsTab products={inventory.data?.recentProducts ?? []} />
						</Card.Body>
					</Card>
				</Tab>
			</Tabs>
		</Container>
	);
}
