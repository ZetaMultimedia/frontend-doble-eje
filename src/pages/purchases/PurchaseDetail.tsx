import { Alert, Badge, Button, Card, Col, Row, Spinner, Table } from "react-bootstrap";
import { useOrder } from "@/api/hooks/useOrders";
import type { Order, OrderStatus } from "@/api/types";
import { formatPrice } from "@/utils/format";
import { PurchaseStatusBadge } from "./PurchaseStatusBadge";
import { formatPurchaseDate, shortOrderId, statusLabel } from "./purchaseUtils";

interface PurchaseDetailProps {
	orderId: string;
	onClose: () => void;
}

type HistoryEvent = {
	from?: OrderStatus;
	to: OrderStatus;
	by?: string;
	at: string;
};

export function PurchaseDetail({ orderId, onClose }: PurchaseDetailProps) {
	const orderQuery = useOrder(orderId);

	return (
		<Card className="purchase-detail shadow-sm" aria-live="polite">
			<Card.Header className="purchase-detail__header d-flex flex-column flex-sm-row align-items-sm-center gap-2 py-3">
				<div className="me-sm-auto">
					<p className="purchase-detail__meta-label mb-1">Detalle de compra</p>
					<h2 className="h5 mb-0" id={`purchase-detail-${orderId}`}>
						Pedido <span className="font-monospace">#{shortOrderId(orderId)}</span>
					</h2>
				</div>
				<div className="d-flex gap-2">
					<Button
						variant="outline-primary"
						size="sm"
						onClick={() => void orderQuery.refetch()}
						disabled={orderQuery.isFetching}
					>
						{orderQuery.isFetching ? "Actualizando…" : "Actualizar"}
					</Button>
					<Button variant="outline-secondary" size="sm" onClick={onClose}>
						Cerrar
					</Button>
				</div>
			</Card.Header>

			<Card.Body className="p-3 p-md-4">
				{orderQuery.isPending && (
					<div className="d-flex justify-content-center py-4">
						<Spinner animation="border" role="status" size="sm">
							<span className="visually-hidden">Cargando detalle del pedido…</span>
						</Spinner>
					</div>
				)}

				{orderQuery.isError && (
					<Alert variant="danger" className="d-flex flex-column flex-sm-row align-items-sm-center gap-3 mb-0">
						<div className="me-sm-auto">
							<p className="fw-semibold mb-1">No pudimos cargar el detalle del pedido.</p>
							<p className="mb-0 small">{orderQuery.error.message}</p>
						</div>
						<Button variant="outline-danger" size="sm" onClick={() => void orderQuery.refetch()}>
							Reintentar
						</Button>
					</Alert>
				)}

				{orderQuery.data && <PurchaseDetailContent order={orderQuery.data} />}
			</Card.Body>
		</Card>
	);
}

function PurchaseDetailContent({ order }: { order: Order }) {
	const historyEvents = (order.history ?? []) as HistoryEvent[];

	return (
		<>
			<Row className="g-3 mb-4">
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Fecha de compra</p>
					<p className="mb-0">{formatPurchaseDate(order.createdAt)}</p>
				</Col>
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Estado del pago</p>
					<PurchaseStatusBadge status={order.status} />
				</Col>
				<Col xs={6} lg={3}>
					<p className="purchase-detail__meta-label">Total</p>
					<p className="mb-0 fw-semibold fs-5">{formatPrice(order.total, order.currency)}</p>
				</Col>
				<Col xs={6} lg={3}>
					<p className="purchase-detail__meta-label">Medio de pago</p>
					<p className="mb-0">
						{order.cash_payment
							? "Efectivo"
							: order.mercadopago_payment_id
								? "Mercado Pago"
								: "No informado"}
					</p>
				</Col>
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Cupón aplicado</p>
					<p className="mb-0">{order.coupon?.trim() ? order.coupon : "Sin cupón"}</p>
				</Col>
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Origen</p>
					<div>
						<Badge bg="light" text="dark" className="border">
							{order.source === "MANUAL" ? "Manual" : "Online"}
						</Badge>
					</div>
				</Col>
			</Row>

			<section aria-labelledby={`order-items-${order._id}`} className="mb-4">
				<h3 id={`order-items-${order._id}`} className="h6 mb-3 purchase-detail__section-title">
					Productos comprados
				</h3>
				<Table responsive size="sm" className="purchase-detail__table align-middle mb-0">
					<thead>
						<tr>
							<th>Producto</th>
							<th className="text-end">Cantidad</th>
							<th className="text-end">Precio unitario</th>
							<th className="text-end">Subtotal</th>
						</tr>
					</thead>
					<tbody>
						{order.items.map((item, index) => (
							<tr key={`${item.product_id}-${index}`}>
								<td>{item.name}</td>
								<td className="text-end">{item.quantity}</td>
								<td className="text-end">{formatPrice(item.unit_price, order.currency)}</td>
								<td className="text-end fw-semibold">{formatPrice(item.subtotal, order.currency)}</td>
							</tr>
						))}
					</tbody>
				</Table>
			</section>

			<section aria-labelledby={`order-history-${order._id}`}>
				<h3 id={`order-history-${order._id}`} className="h6 mb-3 purchase-detail__section-title">
					Historial del pedido
				</h3>
				{historyEvents.length === 0 ? (
					<p className="text-body-secondary mb-0">Todavía no hay movimientos registrados.</p>
				) : (
					<ul className="list-unstyled mb-0 d-grid gap-2">
						{historyEvents.map((event, index) => (
							<li key={`${event.at}-${index}`} className="purchase-history__item">
								<p className="purchase-history__date">{formatPurchaseDate(event.at)}</p>
								<p className="mb-0">
									{event.from ? `${statusLabel(event.from)} → ${statusLabel(event.to)}` : statusLabel(event.to)}
								</p>
								{event.by && <p className="text-body-secondary small mb-0">Por: {event.by}</p>}
							</li>
						))}
					</ul>
				)}
			</section>
		</>
	);
}
