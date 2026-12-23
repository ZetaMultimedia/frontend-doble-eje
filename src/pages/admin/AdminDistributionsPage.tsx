import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Form, Spinner } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useOrders } from "@/api/hooks/useOrders";
import { useUpdateShipping } from "@/api/hooks/useShipping";
import type { DeliveryStatus, Order } from "@/api/types";
import { formatPrice } from "@/utils/format";
import "./AdminDistributionsPage.css";

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const STATUS_LABEL: Record<DeliveryStatus, string> = {
	IN_PREPARATION: "En preparación",
	SCHEDULED: "Entrega programada",
	IN_DISTRIBUTION: "En distribución",
	DELIVERED: "Entregado",
};
const STATUS_NEXT: DeliveryStatus[] = ["IN_PREPARATION", "SCHEDULED", "IN_DISTRIBUTION", "DELIVERED"];

const deliveryOf = (order: Order) => order.shipping ?? order.delivery;

const postalCodeOf = (order: Order) => {
	const address = order.deliveryAddress ?? order.address;
	const postalCode = address?.postalCode?.trim();
	if (postalCode) return postalCode;
	const legacy = (order as Order & { delivery_address?: string }).delivery_address?.match(/\b\d{4,8}\b/)?.[0];
	return legacy || "4000";
};

const addressOf = (order: Order) => {
	const address = order.deliveryAddress ?? order.address;
	if (!address) return "Dirección no informada";
	return [
		address.street && `${address.street}${address.number ? ` ${address.number}` : ""}`,
		address.apartment,
		address.neighborhood,
		address.postalCode,
		address.city,
	].filter(Boolean).join(" · ");
};

const customerOf = (order: Order) => {
	if (order.customer_name) return order.customer_name;
	if (typeof order.user_id === "object") {
		const user = order.user_id as { name?: string; lastname?: string; email?: string };
		return `${user.name ?? ""} ${user.lastname ?? ""}`.trim() || user.email || "Cliente";
	}
	return "Cliente";
};

const confirmed = (order: Order) =>
	order.status === "PAID" || order.payment_status === "APPROVED";

export function AdminDistributionsPage() {
	const ordersQuery = useOrders();
	const updateShipping = useUpdateShipping();

	const [dayFilter, setDayFilter] = useState("");
	const [notice, setNotice] = useState<string | null>(null);

	const confirmedOrders = useMemo(() => (ordersQuery.data ?? []).filter(confirmed), [ordersQuery.data]);
	const grouped = useMemo(() => {
		const groups = new Map<string, Order[]>();
		for (const order of confirmedOrders) {
			const postalCode = postalCodeOf(order);
			groups.set(postalCode, [...(groups.get(postalCode) ?? []), order]);
		}
		return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, "es"));
	}, [confirmedOrders]);

	const error = ordersQuery.error;
	const loading = ordersQuery.isPending;

	const setStatus = (order: Order, status: DeliveryStatus) =>
		updateShipping.mutate(
			{ orderId: order._id, changes: { status } },
			{
				onSuccess: () => setNotice(`Pedido actualizado: ${STATUS_LABEL[status]}.`),
				onError: (cause) => setNotice(cause instanceof ApiError ? cause.message : "No se pudo actualizar el pedido."),
			},
		);

	const schedule = (order: Order, scheduledAt: string) =>
		updateShipping.mutate(
			{
				orderId: order._id,
				changes: { status: "SCHEDULED", scheduledAt: new Date(scheduledAt).toISOString() },
			},
			{
				onSuccess: () => setNotice("La preparación y la entrega quedaron programadas."),
				onError: (cause) => setNotice(cause instanceof ApiError ? cause.message : "No se pudo programar la entrega."),
			},
		);

	return (
		<div className="distribution-page">
			<div className="distribution-header">
				<div>
					<p className="distribution-kicker">OPERACIÓN / ENTREGAS</p>
					<h1>Distribuciones</h1>
					<p>Pedidos agrupados por código postal.</p>
				</div>
			</div>

			{notice && (
				<Alert variant={notice.includes("No se") || notice.includes("pudo") ? "danger" : "success"} dismissible onClose={() => setNotice(null)}>
					{notice}
				</Alert>
			)}
			{error && (
				<Alert variant="danger">
					No pudimos cargar la distribución. {error instanceof ApiError ? error.message : "Reintentá más tarde."}
				</Alert>
			)}

			<div className="distribution-summary">
				<Card><Card.Body><span>Confirmados</span><strong>{confirmedOrders.length}</strong></Card.Body></Card>
				<Card><Card.Body><span>Códigos postales</span><strong>{grouped.length}</strong></Card.Body></Card>
				<Card><Card.Body><span>Código por defecto</span><strong>4000</strong></Card.Body></Card>
			</div>

			<div className="distribution-tabs">
					<div className="distribution-toolbar">
						<Form.Select
							aria-label="Filtrar por día"
							value={dayFilter}
							onChange={(event) => setDayFilter(event.target.value)}
						>
							<option value="">Todos los días</option>
							{DAY_NAMES.map((day, index) => <option key={day} value={index}>{day}</option>)}
						</Form.Select>
					</div>

					{loading ? (
						<div className="distribution-loading"><Spinner animation="border" role="status" /></div>
					) : (
						<div className="distribution-grid">
							{grouped.map(([postalCode, orders]) => {
								const filtered = dayFilter
									? orders.filter((order) => {
										const day = deliveryOf(order)?.deliveryDay;
										return day === Number(dayFilter);
									})
									: orders;
								if (!filtered.length) return null;
								return (
									<section className="distribution-column" key={postalCode}>
										<header>
											<div><span className="distribution-column__mark" /><h2>CP {postalCode}</h2></div>
											<Badge bg="dark">{filtered.length}</Badge>
										</header>
										<div className="distribution-cards">
											{filtered.map((order) => (
												<OrderCard
													key={order._id}
													order={order}
													onStatus={setStatus}
													onSchedule={schedule}
													pending={updateShipping.isPending}
												/>
											))}
										</div>
									</section>
								);
							})}

							{confirmedOrders.length === 0 && (
								<Alert variant="light" className="distribution-empty">
									Todavía no hay pedidos con pago confirmado para distribuir.
								</Alert>
							)}
						</div>
					)}
			</div>
		</div>
	);
}

interface OrderCardProps {
	order: Order;
	onStatus: (order: Order, status: DeliveryStatus) => void;
	onSchedule: (order: Order, scheduledAt: string) => void;
	pending: boolean;
}

function OrderCard({ order, onStatus, onSchedule, pending }: OrderCardProps) {
	const [scheduledAt, setScheduledAt] = useState("");
	const delivery = deliveryOf(order);
	const currentStatus = delivery?.status ?? "IN_PREPARATION";
	const currentIndex = STATUS_NEXT.indexOf(currentStatus);
	return (
		<Card className="distribution-order">
			<Card.Body>
				<div className="distribution-order__top">
					<div>
						<span>PEDIDO #{order._id.slice(-6).toUpperCase()}</span>
						<strong>{customerOf(order)}</strong>
					</div>
					<span className="distribution-order__total">{formatPrice(order.total, order.currency)}</span>
				</div>
				<p className="distribution-order__address">{addressOf(order)}</p>
				<div className="distribution-order__state">
					<Badge bg={currentStatus === "DELIVERED" ? "success" : "warning"} text={currentStatus === "DELIVERED" ? undefined : "dark"}>
						{STATUS_LABEL[currentStatus]}
					</Badge>
					{delivery?.scheduledAt && <small>{new Date(delivery.scheduledAt).toLocaleString("es-AR")}</small>}
				</div>
				<div className="distribution-order__actions">
					{currentStatus === "IN_PREPARATION" && (
						<div className="distribution-order__schedule">
							<Form.Control
								size="sm"
								type="datetime-local"
								aria-label="Fecha y hora de entrega"
								value={scheduledAt}
								onChange={(event) => setScheduledAt(event.target.value)}
							/>
							<Button
								size="sm"
								variant="dark"
								disabled={pending || !scheduledAt}
								onClick={() => onSchedule(order, scheduledAt)}
							>
								Programar entrega
							</Button>
						</div>
					)}
					{STATUS_NEXT.slice(currentIndex + 1).slice(0, 1).map((status) =>
						status !== "SCHEDULED" ? (
							<Button
								key={status}
								size="sm"
								variant={status === "DELIVERED" ? "success" : "dark"}
								disabled={pending}
								onClick={() => onStatus(order, status)}
							>
								{status === "IN_DISTRIBUTION" ? "Enviar" : status === "DELIVERED" ? "Marcar entregado" : "Preparar"}
							</Button>
						) : null,
					)}
				</div>
			</Card.Body>
		</Card>
	);
}
