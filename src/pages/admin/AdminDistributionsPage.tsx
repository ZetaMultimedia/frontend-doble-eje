import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Form, Spinner, Tab, Tabs } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useOrders, useUpdateOrderStatus } from "@/api/hooks/useOrders";
import { useUpdateZone, useZones } from "@/api/hooks/useZones";
import type { Order, OrderDeliveryInput, OrderStatus, Zone } from "@/api/types";
import { formatPrice } from "@/utils/format";
import { orderStatusInfo } from "@/utils/orderStatus";
import { ConfirmModal } from "./catalog/ConfirmModal";
import { ZoneFormModal } from "./distributions/ZoneFormModal";
import "./AdminDistributionsPage.css";

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// Orders with a confirmed payment, still on their way (43 - endpoint/shipping).
const IN_PROGRESS: OrderStatus[] = ["PAID", "PREPARING", "SCHEDULED", "IN_DISTRIBUTION"];

const zoneIdOf = (order: Order) => {
	const zone = order.delivery_zone_id;
	return (zone && typeof zone === "object" ? zone._id : zone) ?? null;
};

const customerOf = (order: Order) => {
	if (order.customer_name) return order.customer_name;
	if (typeof order.user_id === "object") {
		const user = order.user_id as { firstName?: string; lastName?: string; email?: string };
		return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email || "Cliente";
	}
	return "Cliente";
};

const errorText = (cause: unknown, fallback: string) => (cause instanceof ApiError ? cause.message : fallback);

export function AdminDistributionsPage() {
	const zonesQuery = useZones();
	const ordersQuery = useOrders();
	const updateStatus = useUpdateOrderStatus();
	const updateZone = useUpdateZone();

	const [editing, setEditing] = useState<Zone | null>(null);
	const [creating, setCreating] = useState(false);
	const [deactivating, setDeactivating] = useState<Zone | null>(null);
	const [dayFilter, setDayFilter] = useState("");
	const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

	const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);
	const activeZones = zones.filter((zone) => zone.active !== false);
	const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
	const inProgress = useMemo(() => orders.filter((order) => IN_PROGRESS.includes(order.status)), [orders]);
	const delivered = orders.filter((order) => order.status === "DELIVERED").length;
	const unassigned = inProgress.filter((order) => !zoneIdOf(order));

	const grouped = activeZones.map((zone) => ({
		zone,
		orders: inProgress.filter((order) => zoneIdOf(order) === zone._id),
	}));

	const error = zonesQuery.error ?? ordersQuery.error;
	const loading = zonesQuery.isPending || ordersQuery.isPending;

	// Every step is a status change; the zone, address and date go with it.
	const advance = (order: Order, status: OrderStatus, delivery: OrderDeliveryInput) =>
		updateStatus.mutate(
			{ id: order._id, status, delivery },
			{
				onSuccess: () =>
					setNotice({ text: `Pedido #${order._id.slice(-6).toUpperCase()}: ${orderStatusInfo(status).label}.`, error: false }),
				onError: (cause) => setNotice({ text: errorText(cause, "No se pudo actualizar el pedido."), error: true }),
			},
		);

	const deactivate = () => {
		if (!deactivating) return;
		updateZone.mutate(
			{ id: deactivating._id, changes: { active: false } },
			{
				onSuccess: () => {
					setNotice({ text: `${deactivating.name} quedó desactivada.`, error: false });
					setDeactivating(null);
				},
				onError: (cause) => setNotice({ text: errorText(cause, "No se pudo desactivar la zona."), error: true }),
			},
		);
	};

	const inDay = (order: Order, zone: Zone) => {
		if (!dayFilter) return true;
		const day = order.scheduled_delivery_day;
		return day !== undefined && day !== null ? day === Number(dayFilter) : zone.deliveryDays.includes(Number(dayFilter));
	};

	return (
		<div className="distribution-page">
			<div className="distribution-header">
				<div>
					<p className="distribution-kicker">OPERACIÓN / ENTREGAS</p>
					<h1>Distribuciones</h1>
					<p>Qué se reparte, dónde y qué día.</p>
				</div>
				<Button onClick={() => setCreating(true)}>Nueva zona</Button>
			</div>

			{notice && (
				<Alert variant={notice.error ? "danger" : "success"} dismissible onClose={() => setNotice(null)}>
					{notice.text}
				</Alert>
			)}
			{error && (
				<Alert variant="danger">
					No pudimos cargar la distribución. {error instanceof ApiError ? error.message : "Reintentá más tarde."}
				</Alert>
			)}

			<div className="distribution-summary">
				<Card><Card.Body><span>Por entregar</span><strong>{inProgress.length}</strong></Card.Body></Card>
				<Card className={unassigned.length ? "distribution-summary__alert" : ""}>
					<Card.Body><span>Sin zona</span><strong>{unassigned.length}</strong></Card.Body>
				</Card>
				<Card><Card.Body><span>Zonas activas</span><strong>{activeZones.length}</strong></Card.Body></Card>
				<Card><Card.Body><span>Entregados</span><strong>{delivered}</strong></Card.Body></Card>
			</div>

			<Tabs defaultActiveKey="routes" className="distribution-tabs" mountOnEnter>
				<Tab eventKey="routes" title="Pedidos por zona">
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
							{unassigned.length > 0 && (
								<section className="distribution-column distribution-column--alert">
									<header>
										<div><span className="distribution-column__mark">!</span><h2>Sin zona asignada</h2></div>
										<Badge bg="danger">{unassigned.length}</Badge>
									</header>
									<div className="distribution-cards">
										{unassigned.map((order) => (
											<OrderCard
												key={order._id}
												order={order}
												zones={activeZones}
												onAdvance={advance}
												pending={updateStatus.isPending}
											/>
										))}
									</div>
								</section>
							)}

							{grouped.map(({ zone, orders }) => {
								const filtered = orders.filter((order) => inDay(order, zone));
								if (!filtered.length) return null;
								return (
									<section className="distribution-column" key={zone._id}>
										<header>
											<div><span className="distribution-column__mark" /><h2>{zone.name}</h2></div>
											<Badge bg="dark">{filtered.length}</Badge>
										</header>
										<p className="distribution-column__days">
											{zone.deliveryDays.map((day) => DAY_NAMES[day]).join(" · ") || "Sin días configurados"}
										</p>
										<div className="distribution-cards">
											{filtered.map((order) => (
												<OrderCard
													key={order._id}
													order={order}
													zones={activeZones}
													onAdvance={advance}
													pending={updateStatus.isPending}
												/>
											))}
										</div>
									</section>
								);
							})}

							{inProgress.length === 0 && (
								<Alert variant="light" className="distribution-empty">
									No hay pedidos con pago confirmado pendientes de entrega.
								</Alert>
							)}
						</div>
					)}
				</Tab>

				<Tab eventKey="zones" title="Zonas y cobertura">
					<div className="zone-list">
						{zones.map((zone) => (
							<Card className={`zone-row${zone.active !== false ? "" : " is-inactive"}`} key={zone._id}>
								<Card.Body>
									<div className="zone-row__identity">
										<span className="zone-row__dot" style={zone.color ? { background: zone.color } : undefined} />
										<div>
											<h2>{zone.name}</h2>
											<p>{zone.description || "Sin descripción"}</p>
										</div>
										<Badge bg={zone.active !== false ? "success" : "secondary"}>{zone.active !== false ? "Activa" : "Inactiva"}</Badge>
									</div>
									<div className="zone-row__details">
										<div><span>DÍAS</span><strong>{zone.deliveryDays.map((day) => DAY_NAMES[day]).join(", ")}</strong></div>
										<div><span>ÁREA</span><strong>{zoneAreaLabel(zone)}</strong></div>
									</div>
									<div className="zone-row__actions">
										<Button size="sm" variant="outline-primary" onClick={() => setEditing(zone)}>Editar</Button>
										{zone.active !== false ? (
											<Button size="sm" variant="outline-danger" onClick={() => setDeactivating(zone)}>Desactivar</Button>
										) : (
											<Button
												size="sm"
												variant="outline-secondary"
												onClick={() => updateZone.mutate(
													{ id: zone._id, changes: { active: true } },
													{
														onSuccess: () => setNotice({ text: `${zone.name} quedó activa.`, error: false }),
														onError: (cause) => setNotice({ text: errorText(cause, "No se pudo activar la zona."), error: true }),
													},
												)}
											>
												Activar
											</Button>
										)}
									</div>
								</Card.Body>
							</Card>
						))}
						{zones.length === 0 && (
							<Alert variant="light" className="distribution-empty">Todavía no hay zonas configuradas.</Alert>
					 )}
					</div>
				</Tab>
			</Tabs>

			{(creating || editing) && (
				<ZoneFormModal
					zone={editing}
					onClose={() => { setCreating(false); setEditing(null); }}
					onSaved={(message) => {
						setNotice({ text: message, error: false });
						setCreating(false);
						setEditing(null);
					}}
				/>
			)}

			<ConfirmModal
				show={Boolean(deactivating)}
				title="Desactivar zona"
				confirmLabel="Desactivar"
				pending={updateZone.isPending}
				error={updateZone.isError ? (updateZone.error instanceof ApiError ? updateZone.error.message : "No se pudo desactivar.") : null}
				onCancel={() => setDeactivating(null)}
				onConfirm={deactivate}
			>
				<p className="mb-0">La zona dejará de estar disponible para nuevas asignaciones.</p>
			</ConfirmModal>
		</div>
	);
}

function zoneAreaLabel(zone: Zone) {
	const ring = zone.area?.coordinates?.[0] ?? [];
	// GeoJSON repeats the first point at the end.
	const points = ring.length > 1 && ring[0]?.join() === ring.at(-1)?.join() ? ring.length - 1 : ring.length;
	return points ? `Polígono de ${points} puntos` : "Sin área";
}

interface OrderCardProps {
	order: Order;
	zones: Zone[];
	onAdvance: (order: Order, status: OrderStatus, delivery: OrderDeliveryInput) => void;
	pending: boolean;
}

// One step per status. Zone and address are only sent with the next step,
// because the backend saves delivery data together with a status change.
function OrderCard({ order, zones, onAdvance, pending }: OrderCardProps) {
	const savedZone = zoneIdOf(order) ?? "";
	const [zoneId, setZoneId] = useState(savedZone);
	const [address, setAddress] = useState(order.delivery_address ?? "");
	const [scheduledAt, setScheduledAt] = useState("");
	const status = orderStatusInfo(order.status);
	const zone = zones.find((item) => item._id === zoneId);
	const scheduleDay = scheduledAt ? new Date(scheduledAt).getDay() : undefined;
	const offDay = zone && scheduleDay !== undefined && !zone.deliveryDays.includes(scheduleDay);

	const delivery = (): OrderDeliveryInput => ({
		...(zoneId && zoneId !== savedZone && { delivery_zone_id: zoneId }),
		// The backend doesn't take an empty address.
		...(address.trim() && address.trim() !== (order.delivery_address ?? "") && { delivery_address: address.trim() }),
	});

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
				<div className="distribution-order__state">
					<Badge bg={status.bg} text={status.text}>{status.label}</Badge>
					{order.scheduled_delivery_date && (
						<small>{new Date(order.scheduled_delivery_date).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}</small>
					)}
				</div>
				<Form.Control
					size="sm"
					className="mb-2"
					aria-label={`Dirección de entrega del pedido ${order._id}`}
					placeholder="Dirección de entrega"
					value={address}
					maxLength={500}
					disabled={pending}
					onChange={(event) => setAddress(event.target.value)}
				/>
				<Form.Select
					size="sm"
					aria-label={`Zona del pedido ${order._id}`}
					value={zoneId}
					disabled={pending}
					onChange={(event) => setZoneId(event.target.value)}
				>
					<option value="">Sin zona — asignar</option>
					{zones.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
				</Form.Select>
				{!zoneId && order.delivery_zone_name && <small>{order.delivery_zone_name}</small>}
				{(zoneId !== savedZone || address.trim() !== (order.delivery_address ?? "")) && (
					<small className="d-block text-body-secondary mt-1">Se guarda con el próximo paso.</small>
				)}
				<div className="distribution-order__actions">
					{order.status === "PAID" && (
						<Button size="sm" variant="dark" disabled={pending} onClick={() => onAdvance(order, "PREPARING", delivery())}>
							Preparar
						</Button>
					)}
					{order.status === "PREPARING" && (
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
								disabled={pending || !scheduledAt || !zoneId}
								onClick={() =>
									onAdvance(order, "SCHEDULED", {
										...delivery(),
										scheduled_delivery_date: new Date(scheduledAt).toISOString(),
										scheduled_delivery_day: scheduleDay,
									})
								}
							>
								Programar entrega
							</Button>
							{!zoneId && <small className="text-body-secondary">Asigná una zona para programar.</small>}
							{offDay && <small className="text-warning-emphasis">{zone.name} no reparte los {DAY_NAMES[scheduleDay!]?.toLowerCase()}.</small>}
						</div>
					)}
					{order.status === "SCHEDULED" && (
						<Button size="sm" variant="dark" disabled={pending} onClick={() => onAdvance(order, "IN_DISTRIBUTION", delivery())}>
							Salió a reparto
						</Button>
					)}
					{order.status === "IN_DISTRIBUTION" && (
						<Button size="sm" variant="success" disabled={pending} onClick={() => onAdvance(order, "DELIVERED", delivery())}>
							Marcar entregado
						</Button>
					)}
				</div>
			</Card.Body>
		</Card>
	);
}
