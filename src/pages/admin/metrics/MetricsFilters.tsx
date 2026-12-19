import { Button, Card, Col, Form, Row } from "react-bootstrap";
import { useMetrics } from "@/api/hooks/useMetrics";
import { useProducts } from "@/api/hooks/useProducts";
import type { MetricsParams } from "@/api/services/metrics.service";

interface Props {
	value: MetricsParams;
	onChange: (value: MetricsParams) => void;
}

export function MetricsFilters({ value, onChange }: Props) {
	// Las opciones se piden sin filtros para que no desaparezcan al elegir una.
	const zones = useMetrics("zones");
	const customers = useMetrics("customers", { limit: 100 });
	const products = useProducts({ limit: 50, includeInactive: true });
	const kits = useMetrics("products");

	const set = (key: keyof MetricsParams, next: string) => onChange({ ...value, [key]: next || undefined });

	const select = (key: keyof MetricsParams, label: string, options: [string, string][]) => (
		<Col xs={12} sm={6} lg={3}>
			<Form.Group controlId={`metrics-${key}`}>
				<Form.Label className="small mb-1">{label}</Form.Label>
				<Form.Select value={value[key] ?? ""} onChange={(e) => set(key, e.target.value)}>
					<option value="">Todos</option>
					{options.map(([id, text]) => (
						<option key={id} value={id}>
							{text}
						</option>
					))}
				</Form.Select>
			</Form.Group>
		</Col>
	);

	const date = (key: "from" | "to", label: string) => (
		<Col xs={12} sm={6} lg={3}>
			<Form.Group controlId={`metrics-${key}`}>
				<Form.Label className="small mb-1">{label}</Form.Label>
				<Form.Control type="date" value={value[key] ?? ""} onChange={(e) => set(key, e.target.value)} />
			</Form.Group>
		</Col>
	);

	const customerOptions = new Map(
		customers.data?.customers.map((c) => [c.userId, `${c.firstName} ${c.lastName}`]),
	);
	const kitOptions = new Map(
	kits.data?.kits.flatMap((k): [string, string][] => (k.kitId ? [[k.kitId, k.name]] : [])),
	);

	return (
		<Card className="mb-4">
			<Card.Body>
				<Row className="g-3">
					{date("from", "Desde")}
					{date("to", "Hasta")}
					{select("method", "Método de pago", [
						["CASH", "Efectivo"],
						["DIRECT_WIRE", "Transferencia"],
					])}
					{select("status", "Estado del pago", [
						["PENDING", "Pendiente"],
						["RECEIPT_SENT", "Comprobante enviado"],
						["IN_REVIEW", "En revisión"],
						["APPROVED", "Aprobado"],
						["REJECTED", "Rechazado"],
						["CANCELLED", "Cancelado"],
					])}
					{select("zone", "Zona", zones.data?.zones.map((z) => [z.zoneId, z.name]) ?? [])}
					{select("customer", "Cliente", [...customerOptions])}
					{select("product", "Producto", products.data?.items.map((p) => [p._id, p.name]) ?? [])}
					{select("kit", "Kit", [...kitOptions])}
					<Col xs={12} sm={6} lg={3} className="d-flex align-items-end">
						<Button variant="outline-secondary" className="w-100" onClick={() => onChange({})}>
							Limpiar filtros
						</Button>
					</Col>
				</Row>
			</Card.Body>
		</Card>
	);
}