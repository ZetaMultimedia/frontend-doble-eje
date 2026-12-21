import { Alert, Badge, Button, Card, Col, Row, Spinner, Table } from "react-bootstrap";
import { useOrder } from "@/api/hooks/useOrders";
import type { Order, OrderStatus } from "@/api/types";
import { PAYMENT_METHODS } from "@/config/payment";
import { PaymentStatusBadge } from "@/components/payment/PaymentStatusBadge";
import { ReceiptActions } from "@/components/payment/ReceiptActions";
import { ReceiptUpload } from "@/components/payment/ReceiptUpload";
import { WireInstructions } from "@/components/payment/WireInstructions";
import { formatPrice } from "@/utils/format";
import {
	canRemoveReceipt,
	canSendReceipt,
	PAYMENT_METHOD_LABEL,
	PAYMENT_STATUS_INFO,
	paymentMethodOf,
	paymentStatusOf,
} from "@/utils/payment";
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
	const method = paymentMethodOf(order);
	const paymentStatus = paymentStatusOf(order);
	const discount = order.discount ?? 0;

	return (
		<>
			<Row className="g-3 mb-4">
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Fecha de compra</p>
					<p className="mb-0">{formatPurchaseDate(order.createdAt)}</p>
				</Col>
				<Col xs={12} md={6} lg={3}>
					<p className="purchase-detail__meta-label">Estado del pago</p>
					<PaymentStatusBadge status={paymentStatus} />
				</Col>
				<Col xs={6} lg={3}>
					<p className="purchase-detail__meta-label">Total</p>
					<p className="mb-0 fw-semibold fs-5">{formatPrice(order.total, order.currency)}</p>
					{discount > 0 && (
						<p className="small text-success mb-0">Incluye − {formatPrice(discount, order.currency)} de descuento</p>
					)}
				</Col>
				<Col xs={6} lg={3}>
					<p className="purchase-detail__meta-label">Medio de pago</p>
					<p className="mb-0">{PAYMENT_METHOD_LABEL[method]}</p>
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

			<section aria-labelledby={`order-payment-${order._id}`} className="mb-4">
				<h3 id={`order-payment-${order._id}`} className="h6 mb-3 purchase-detail__section-title">
					Pago
				</h3>
				<p className="mb-2">{PAYMENT_STATUS_INFO[paymentStatus].help}</p>
				{paymentStatus === "REJECTED" && order.payment_rejection_reason && (
					<Alert variant="danger" className="py-2">
						<span className="fw-semibold">Motivo:</span> {order.payment_rejection_reason}
					</Alert>
				)}
				{order.payment_history && order.payment_history.length > 0 && (
					<ul className="small text-body-secondary mb-3 ps-3">
						{order.payment_history.map((event, index) => (
							<li key={`${event.at}-${index}`}>
								{formatPurchaseDate(event.at)}
								{event.reason ? ` · ${event.reason}` : ""}
							</li>
						))}
					</ul>
				)}
				{order.receipt && (
					<div className="mb-3">
						<p className="small text-body-secondary mb-2">
							Comprobante enviado el {formatPurchaseDate(order.receipt.uploaded_at)}.
						</p>
						<ReceiptActions order={order} canRemove={canRemoveReceipt(order)} />
					</div>
 				)}
			
				{canSendReceipt(order) && (
					<div className="d-grid gap-3">
						{method === "DIRECT_WIRE" && <WireInstructions amount={order.total} currency={order.currency} />}
						{PAYMENT_METHODS[method].allowsReceipt && (
							<ReceiptUpload
								key={order._id}
								orderId={order._id}
								resend={paymentStatus === "REJECTED" || Boolean(order.receipt)}
							/>
						)}
					</div>
				)}
			</section>

			{(order.delivery_address || order.delivery_zone_name || order.scheduled_delivery_date) && (
				<section aria-labelledby={`order-delivery-${order._id}`} className="mb-4">
					<h3 id={`order-delivery-${order._id}`} className="h6 mb-3 purchase-detail__section-title">
						Entrega
					</h3>
					<dl className="row small mb-0">
						{order.delivery_address && (
							<>
								<dt className="col-4 fw-normal text-body-secondary">Dirección</dt>
								<dd className="col-8 mb-1">{order.delivery_address}</dd>
							</>
						)}
						{order.delivery_zone_name && (
							<>
								<dt className="col-4 fw-normal text-body-secondary">Zona</dt>
								<dd className="col-8 mb-1">{order.delivery_zone_name}</dd>
							</>
						)}
						{order.scheduled_delivery_date && (
							<>
								<dt className="col-4 fw-normal text-body-secondary">Fecha</dt>
								<dd className="col-8 mb-1">{formatPurchaseDate(order.scheduled_delivery_date)}</dd>
							</>
						)}
					</dl>
				</section>
			)}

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

			{order.kits && order.kits.length > 0 && (
				<section aria-labelledby={`order-kits-${order._id}`} className="mb-4">
					<h3 id={`order-kits-${order._id}`} className="h6 mb-3 purchase-detail__section-title">
						Kits personalizados
					</h3>
					<div className="d-grid gap-3">
						{order.kits.map((kit, kitIndex) => (
							<Card key={kit.kit_id ?? `${kit.name ?? "kit"}-${kitIndex}`} className="border">
								<Card.Body>
									<div className="d-flex justify-content-between gap-3 mb-2">
										<div>
											<Badge bg="secondary" className="mb-2">Kit</Badge>
											<h4 className="h6 mb-0">{kit.name ?? "Kit personalizado"} · {kit.quantity} unidad(es)</h4>
										</div>
										<strong>{formatPrice(kit.total, kit.currency)}</strong>
									</div>
									<ul className="small text-body-secondary mb-0 ps-3">
										{kit.components.map((component, componentIndex) => (
											<li key={`${component.product_id}-${componentIndex}`}>
												{component.quantity} × {component.name}
												{(component.subcategory_name || component.category_name) && (
													<span> · {component.subcategory_name ?? component.category_name}</span>
												)}
											</li>
										))}
									</ul>
								</Card.Body>
							</Card>
						))}
					</div>
				</section>
			)}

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
