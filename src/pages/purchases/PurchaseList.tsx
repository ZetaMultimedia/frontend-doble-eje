import { Badge, Button, Card, Col, Row } from "react-bootstrap";
import type { Order } from "@/api/types";
import { PaymentStatusBadge } from "@/components/payment/PaymentStatusBadge";
import { formatPrice } from "@/utils/format";
import { PAYMENT_METHOD_LABEL, paymentMethodOf, paymentStatusOf } from "@/utils/payment";
import { countOrderItems, formatPurchaseDate, shortOrderId } from "./purchaseUtils";

interface PurchaseListProps {
	orders: Order[];
	selectedOrderId: string | null;
	onViewDetail: (orderId: string) => void;
}

export function PurchaseList({ orders, selectedOrderId, onViewDetail }: PurchaseListProps) {
	return (
		<Row as="ul" className="list-unstyled g-3 mb-0" aria-label="Listado de compras">
			{orders.map((order, index) => {
				const itemCount = countOrderItems(order.items);
				const isSelected = selectedOrderId === order._id;
				return (
					<Col as="li" xs={12} key={order._id}>
						<Card
							className={`purchase-card shadow-sm ${isSelected ? "purchase-card--selected" : ""}`}
							style={{ animationDelay: `${Math.min(index * 45, 280)}ms` }}
						>
							<Card.Body className="p-3 p-md-4">
								<Row className="g-3 align-items-md-center">
									<Col xs={12} md={4} lg={3}>
										<p className="purchase-card__date small mb-1">
											{formatPurchaseDate(order.createdAt)}
										</p>
										<h2 className="purchase-card__id h6 mb-0">
											Pedido <span className="font-monospace">#{shortOrderId(order._id)}</span>
										</h2>
									</Col>

									<Col xs={6} md={2}>
										<p className="purchase-card__metric-label">Productos</p>
										<p className="mb-0">
											{itemCount} {itemCount === 1 ? "producto" : "productos"}
										</p>
									</Col>

									<Col xs={6} md={2}>
										<p className="purchase-card__metric-label">Total</p>
										<p className="purchase-card__total mb-0 fw-semibold">{formatPrice(order.total, order.currency)}</p>
									</Col>

									<Col xs={12} sm={6} md={2}>
										<p className="purchase-card__metric-label">Estado</p>
										<PaymentStatusBadge status={paymentStatusOf(order)} />
										<div className="mt-2">
											<Badge bg="light" text="dark" className="border">
												{PAYMENT_METHOD_LABEL[paymentMethodOf(order)]}
											</Badge>
										</div>
									</Col>

									<Col xs={12} sm={6} md={2} lg={3} className="text-sm-start text-md-end">
										<Button
											variant={isSelected ? "primary" : "outline-primary"}
											onClick={() => onViewDetail(order._id)}
											aria-label={`${isSelected ? "Cerrar" : "Ver"} detalle del pedido ${shortOrderId(order._id)}`}
											aria-expanded={isSelected}
											aria-controls={`purchase-detail-${order._id}`}
										>
											{isSelected ? "Cerrar detalle" : "Ver detalle"}
										</Button>
									</Col>
								</Row>
							</Card.Body>
						</Card>
					</Col>
				);
			})}
		</Row>
	);
}
