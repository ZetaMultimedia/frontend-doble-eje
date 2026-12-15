import { useState } from "react";
import { Alert, Button, Modal, Table } from "react-bootstrap";
import { useUpdateOrderStatus } from "@/api/hooks/useOrders";
import type { Order, OrderStatus } from "@/api/types";
import { formatPrice } from "@/utils/format";
import { customer, date, email, STATUS } from "./orderUtils";
import { StatusBadge } from "./StatusBadge";

// Same transitions the backend accepts.
const NEXT: Record<OrderStatus, OrderStatus[]> = {
	PENDING: ["PAID", "CANCELLED"],
	PAID: ["CANCELLED"],
	CANCELLED: [],
};
const ACTION: Record<OrderStatus, string> = {
	PENDING: "Volver a pendiente",
	PAID: "Marcar como pagado",
	CANCELLED: "Cancelar pedido",
};

export function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
	const update = useUpdateOrderStatus();
	const [confirmCancel, setConfirmCancel] = useState(false);
	const change = (status: OrderStatus) => {
		if (status === "CANCELLED" && !confirmCancel) return setConfirmCancel(true);
		update.mutate({ id: order._id, status });
	};
	return (
		<Modal show onHide={onClose} size="lg">
			<Modal.Header closeButton><Modal.Title className="h5">Pedido #{order._id.slice(-6)}</Modal.Title></Modal.Header>
			<Modal.Body>
				{update.isError && <Alert variant="danger">{update.error.message}</Alert>}
				<p><StatusBadge status={order.status} /> {customer(order)} {email(order)}</p>
				<p className="small text-body-secondary">
					{order.cash_payment ? "Pago en efectivo. " : ""}
					ID de pago: {order.mercadopago_payment_id ?? "sin registrar"}. Cupón: {order.coupon ?? "sin cupón"}.
				</p>
				<Table size="sm" responsive>
					<thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
					<tbody>
						{order.items.map((item) => (
							<tr key={item.product_id}>
								<td>{item.name}</td>
								<td>{item.quantity}</td>
								<td>{formatPrice(item.unit_price, order.currency)}</td>
								<td>{formatPrice(item.subtotal, order.currency)}</td>
							</tr>
						))}
					</tbody>
				</Table>
				<p className="text-end fw-bold">Total: {formatPrice(order.total, order.currency)}</p>
				<h2 className="h6">Historial</h2>
				<ul className="small">
					<li>{date(order.createdAt)}: pedido creado</li>
					{order.history?.filter((event) => event.from).map((event) => (
						<li key={event.at}>{date(event.at)}: {STATUS[event.from!].label} a {STATUS[event.to].label}</li>
					))}
				</ul>
			</Modal.Body>
			<Modal.Footer>
				{NEXT[order.status].map((status) => (
					<Button key={status} variant={status === "CANCELLED" ? "outline-danger" : "primary"} disabled={update.isPending} onClick={() => change(status)}>
						{status === "CANCELLED" && confirmCancel ? "Confirmar cancelación" : ACTION[status]}
					</Button>
				))}
			</Modal.Footer>
		</Modal>
	);
}