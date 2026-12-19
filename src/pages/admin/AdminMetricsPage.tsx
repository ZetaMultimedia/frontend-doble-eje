import { useState } from "react";
import { Alert, Card, Col, Container, Row, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import { ApiError } from "@/api/errors";
import { useMetrics } from "@/api/hooks/useMetrics";
import type { MetricsParams, Sales } from "@/api/services/metrics.service";
import { PATHS } from "@/router/paths";
import { formatPrice } from "@/utils/format";
import { MetricsFilters } from "./metrics/MetricsFilters";
import { MetricsSection } from "./metrics/MetricsSection";

const METHOD = { CASH: "Efectivo", DIRECT_WIRE: "Transferencia" };
const STATUS = {
	PENDING: "Pendiente",
	RECEIPT_SENT: "Comprobante enviado",
	IN_REVIEW: "En revisión",
	APPROVED: "Aprobado",
	REJECTED: "Rechazado",
	CANCELLED: "Cancelado",
};

// Los montos nunca se suman entre monedas.
const money = (sales: Sales[]) =>
	sales.length ? sales.map((s) => formatPrice(s.revenue, s.currency)).join(" + ") : "—";

const campaignLink = (query: Record<string, string>) =>
	`${PATHS.adminPromotions}?${new URLSearchParams({ nuevo: "1", ...query })}`;

export function AdminMetricsPage() {
	const [filters, setFilters] = useState<MetricsParams>({});
	const summary = useMetrics("summary", filters);
	const zones = useMetrics("zones", filters);
	const activity = useMetrics("activity", filters);
	const customers = useMetrics("customers", filters);
	const products = useMetrics("products", filters);

	const reports = [summary, zones, activity, customers, products];
	const error = reports.find((report) => report.error)?.error;
	const data = summary.data;

	const cards = data
		? [
				{ label: "Ventas confirmadas", value: money(data.sales) },
				{ label: "Pedidos", value: data.payments.reduce((total, p) => total + p.orders, 0) },
				{
					label: "Ticket promedio",
					value: data.sales.map((s) => formatPrice(s.averageTicket, s.currency)).join(" · ") || "—",
				},
				{ label: "Reservas pendientes", value: `${data.reservations.orders} (${data.reservations.units} u.)` },
				{
					label: "Stock actual",
					value: `${data.stock.units} u.`,
					note: `${data.stock.outOfStock} sin stock · ${data.stock.lowStock} con stock bajo`,
				},
			]
		: [];

	return (
		<Container className="py-4">
			<h1 className="h3 mb-3">Métricas</h1>
			<MetricsFilters value={filters} onChange={setFilters} />

			{error && (
				<Alert variant="danger" role="alert">
					{error instanceof ApiError ? error.message : "No se pudieron cargar las métricas."}
				</Alert>
			)}
			{reports.some((report) => report.isFetching) && (
				<Spinner animation="border" size="sm" className="mb-3" role="status" />
			)}

			<Row className="g-3 mb-4">
				{cards.map((card) => (
					<Col key={card.label} xs={12} sm={6} xl={3}>
						<Card className="h-100">
							<Card.Body>
								<p className="small text-body-secondary mb-1">{card.label}</p>
								<p className="h4 mb-0">{card.value}</p>
								{card.note && <p className="small text-body-secondary mb-0">{card.note}</p>}
							</Card.Body>
						</Card>
					</Col>
				))}
			</Row>

			<MetricsSection
				title="Pagos por método y estado"
				headers={["Método", "Estado", "Pedidos", "Monto"]}
				rows={(data?.payments ?? []).map((p) => ({
					key: `${p.paymentMethod}-${p.paymentStatus}-${p.currency}`,
					cells: [METHOD[p.paymentMethod], STATUS[p.paymentStatus], p.orders, formatPrice(p.amount, p.currency)],
				}))}
			/>

			<MetricsSection
				title="Actividad por día"
				headers={["Fecha", "Método", "Estado", "Pedidos", "Monto"]}
				rows={(activity.data?.days ?? []).map((d) => ({
					key: `${d.date}-${d.paymentMethod}-${d.paymentStatus}-${d.currency}`,
					cells: [
						d.date.split("-").reverse().join("/"),
						METHOD[d.paymentMethod],
						STATUS[d.paymentStatus],
						d.orders,
						formatPrice(d.amount, d.currency),
					],
				}))}
			/>

			<MetricsSection
				title="Zonas y entregas"
				headers={["Zona", "Entregas", "Ventas confirmadas"]}
				rows={[
					...(zones.data?.zones ?? []).map((z) => ({
						key: z.zoneId,
						cells: [z.name, z.deliveries, money(z.sales)],
					})),
					...(zones.data?.unassigned.length
						? [{ key: "none", cells: ["Sin zona", "—", money(zones.data.unassigned)] }]
						: []),
				]}
			/>

			<MetricsSection
				title="Mejores clientes"
				headers={["Cliente", "Email", "Compras", "Total", "Acción"]}
				rows={(customers.data?.customers ?? []).map((c) => ({
					key: `${c.userId}-${c.currency}`,
					cells: [
						`${c.firstName} ${c.lastName}`,
						c.email,
						c.orders,
						formatPrice(c.revenue, c.currency),
						<Link to={campaignLink({ usuario: c.userId })}>Crear promoción</Link>,
					],
				}))}
			/>

			<MetricsSection
				title="Productos más vendidos"
				headers={["Producto", "Unidades", "Ventas", "Stock", "Acción"]}
				rows={(products.data?.products ?? []).map((p) => ({
					key: `${p.productId}-${p.currency}`,
					cells: [
						p.name,
						p.units,
						formatPrice(p.revenue, p.currency),
						p.stock ?? "—",
						<Link
							to={campaignLink({ producto: p.productId, ...(p.categoryId && { categoria: p.categoryId }) })}
						>
							Crear promoción
						</Link>,
					],
				}))}
			/>

			<MetricsSection
				title="Kits"
				headers={["Kit", "Cantidad", "Ventas"]}
				rows={(products.data?.kits ?? []).map((k) => ({
					key: `${k.kitId}-${k.currency}`,
					cells: [k.name, k.quantity, formatPrice(k.revenue, k.currency)],
				}))}
			/>

			<MetricsSection
				title="Componentes de kits"
				headers={["Componente", "Kit", "Unidades", "Ventas"]}
				rows={(products.data?.kitComponents ?? []).map((c) => ({
					key: `${c.kitId}-${c.productId}-${c.currency}`,
					cells: [
						c.name,
						products.data?.kits.find((k) => k.kitId === c.kitId)?.name ?? "Kit sin regla",
						c.units,
						formatPrice(c.revenue, c.currency),
					],
				}))}
			/>

				<MetricsSection
				title="Impacto de cupones"
				headers={["Cupón", "Método", "Pedidos", "Descuento", "Ventas"]}
				rows={(data?.coupons ?? []).map((c) => ({
					key: `${c.code}-${c.paymentMethod}-${c.currency}`,
					cells: [
						c.code,
						METHOD[c.paymentMethod],
						c.orders,
						c.discount ? formatPrice(c.discount, c.currency) : "—",
						formatPrice(c.revenue, c.currency),
					],
				}))}
			/>
		</Container>
	);
}