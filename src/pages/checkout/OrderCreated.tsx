import { Card, Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import type { Order } from "@/api/types";
import { PAYMENT_METHODS } from "@/config/payment";
import { PaymentStatusBadge } from "@/components/payment/PaymentStatusBadge";
import { ReceiptUpload } from "@/components/payment/ReceiptUpload";
import { WireInstructions } from "@/components/payment/WireInstructions";
import { purchaseDetailPath, PATHS } from "@/router/paths";
import { formatPrice } from "@/utils/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_INFO, paymentMethodOf, paymentStatusOf } from "@/utils/payment";
import { shortOrderId } from "@/pages/purchases/purchaseUtils";

// Shown after the order is created, with the amounts the backend computed.
export function OrderCreated({ order }: { order: Order }) {
	const method = paymentMethodOf(order);
	const status = paymentStatusOf(order);
	const discount = order.discount ?? 0;

	return (
		<Container className="py-4 py-md-5" style={{ maxWidth: 760 }}>
			<div className="text-center mb-4">
				<p className="display-6 mb-2" aria-hidden="true">
					✓
				</p>
				<h1 className="h2 mb-2">¡Pedido creado!</h1>
				<p className="text-body-secondary mb-0">
					Pedido <span className="font-monospace fw-semibold">#{shortOrderId(order._id)}</span>. Lo podés
					seguir desde Mis compras.
				</p>
			</div>

			<Card className="border-0 shadow-sm mb-4">
				<Card.Body className="p-4">
					<Row className="g-3 mb-3">
						<Col xs={6}>
							<p className="small text-body-secondary mb-1">Medio de pago</p>
							<p className="mb-0 fw-semibold">{PAYMENT_METHOD_LABEL[method]}</p>
						</Col>
						<Col xs={6}>
							<p className="small text-body-secondary mb-1">Estado del pago</p>
							<PaymentStatusBadge status={status} />
						</Col>
					</Row>
					<dl className="mb-3">
						{discount > 0 && (
							<>
								<div className="d-flex justify-content-between">
									<dt className="fw-normal">Subtotal</dt>
									<dd className="mb-1">{formatPrice(order.subtotal ?? order.total + discount, order.currency)}</dd>
								</div>
								<div className="d-flex justify-content-between text-success">
									<dt className="fw-normal">Descuento{order.coupon ? ` (${order.coupon})` : ""}</dt>
									<dd className="mb-1">− {formatPrice(discount, order.currency)}</dd>
								</div>
							</>
						)}
						<div className="d-flex justify-content-between fs-5 fw-bold border-top pt-2">
							<dt>Total</dt>
							<dd className="mb-0" data-testid="created-total">
								{formatPrice(order.total, order.currency)}
							</dd>
						</div>
					</dl>
					<p className="small text-body-secondary mb-0">{PAYMENT_STATUS_INFO[status].help}</p>
				</Card.Body>
			</Card>

			<Card className="border-0 shadow-sm mb-4">
				<Card.Body className="p-4 d-grid gap-3">
					{method === "DIRECT_WIRE" ? (
						<WireInstructions amount={order.total} currency={order.currency} />
					) : (
						<p className="mb-0">Pagás en efectivo al recibir o retirar el pedido. Te contactamos para coordinar.</p>
					)}
					{PAYMENT_METHODS[method].allowsReceipt && <ReceiptUpload orderId={order._id} />}
				</Card.Body>
			</Card>

			<div className="d-flex flex-wrap justify-content-center gap-2">
				<Link to={purchaseDetailPath(order._id)} className="btn btn-primary">
					Ver en Mis compras
				</Link>
				<Link to={PATHS.catalog} className="btn btn-outline-secondary">
					Seguir comprando
				</Link>
			</div>
		</Container>
	);
}
