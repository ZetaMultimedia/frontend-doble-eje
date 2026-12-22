import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Form, Spinner, Tab, Tabs } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useOrders } from "@/api/hooks/useOrders";
import { useShipping, useAssignShippingZone, useUpdateShipping } from "@/api/hooks/useShipping";
import { useDeleteZone, useUpdateZone, useZones } from "@/api/hooks/useZones";
import type { DeliveryStatus, Order, Zone } from "@/api/types";
import { formatPrice } from "@/utils/format";
import { ConfirmModal } from "./catalog/ConfirmModal";
import { ZoneFormModal } from "./distributions/ZoneFormModal";
import "./AdminDistributionsPage.css";

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const STATUS_LABEL: Record<DeliveryStatus, string> = {
	IN_PREPARATION: "En preparación",
	SCHEDULED: "Entrega programada",
	IN_DISTRIBUTION: "En distribución",
	DELIVERED: "Entregado",
};
const STATUS_NEXT: DeliveryStatus[] = ["IN_PREPARATION", "SCHEDULED", "IN_DISTRIBUTION", "DELIVERED"];

const zoneIdOf = (order: Order) =>
	typeof order.zone_id === "object" ? order.zone_id?._id : order.zone_id ??
	order.delivery?.zone_id ?? order.shipping?.zone_id ?? null;

const zoneNameOf = (order: Order) =>
	typeof order.zone_id === "object" ? order.zone_id?.name : undefined;

const deliveryOf = (order: Order) => order.shipping ?? order.delivery;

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
	const zonesQuery = useZones();
	const shippingQuery = useShipping();
	const ordersQuery = useOrders();
	const updateShipping = useUpdateShipping();
	const assignZone = useAssignShippingZone();
	const updateZone = useUpdateZone();
	const deleteZone = useDeleteZone();

	const [editing, setEditing] = useState<Zone | null>(null);
	const [creating, setCreating] = useState(false);
	const [deactivating, setDeactivating] = useState<Zone | null>(null);
	const [toDelete, setToDelete] = useState<Zone | null>(null);
	const [deletePassword, setDeletePassword] = useState("");
	const [dayFilter, setDayFilter] = useState("");
	const [notice, setNotice] = useState<string | null>(null);

	const zones = zonesQuery.data ?? [];
	const sourceOrders = shippingQuery.data?.length ? shippingQuery.data : ordersQuery.data ?? [];
	const confirmedOrders = useMemo(() => sourceOrders.filter(confirmed), [sourceOrders]);
	const unassigned = confirmedOrders.filter((order) => !zoneIdOf(order));
	const activeZones = zones.filter((zone) => zone.active);

	const grouped = activeZones.map((zone) => ({
		zone,
		orders: confirmedOrders.filter((order) => zoneIdOf(order) === zone._id),
	}));

	const error = zonesQuery.error ?? shippingQuery.error ?? ordersQuery.error;
	const loading = zonesQuery.isPending || (shippingQuery.isPending && ordersQuery.isPending);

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

	const assign = (orderId: string, zoneId: string) =>
		assignZone.mutate(
			{ orderId, zoneId: zoneId || null },
			{
				onSuccess: () => setNotice("La zona del pedido fue actualizada."),
				onError: (cause) => setNotice(cause instanceof ApiError ? cause.message : "No se pudo asignar la zona."),
			},
		);

	const deactivate = () => {
		if (!deactivating) return;
		updateZone.mutate(
			{ id: deactivating._id, changes: { active: false } },
			{
				onSuccess: () => {
					setNotice(`${deactivating.name} quedó desactivada.`);
					setDeactivating(null);
				},
				onError: (cause) => setNotice(cause instanceof ApiError ? cause.message : "No se pudo desactivar la zona."),
			},
		);
	};

	const confirmDelete = () => {
		if (!toDelete || !deletePassword) return;
		deleteZone.mutate(
			{ id: toDelete._id, password: deletePassword },
			{
				onSuccess: (result) => {
					setNotice(result.message);
					setToDelete(null);
					setDeletePassword("");
				},
			},
		);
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
				<Card className={unassigned.length ? "distribution-summary__alert" : ""}>
					<Card.Body><span>Sin zona</span><strong>{unassigned.length}</strong></Card.Body>
				</Card>
				<Card><Card.Body><span>Zonas activas</span><strong>{activeZones.length}</strong></Card.Body></Card>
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
												onAssign={assign}
												onStatus={setStatus}
												onSchedule={schedule}
												pending={assignZone.isPending || updateShipping.isPending}
											/>
										))}
									</div>
								</section>
							)}

							{grouped.map(({ zone, orders }) => {
								const filtered = dayFilter
									? orders.filter((order) => {
										const day = deliveryOf(order)?.deliveryDay;
										return day !== undefined ? day === Number(dayFilter) : zone.deliveryDays.includes(Number(dayFilter));
									})
									: orders;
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
													onAssign={assign}
													onStatus={setStatus}
													onSchedule={schedule}
													pending={assignZone.isPending || updateShipping.isPending}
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
				</Tab>

				<Tab eventKey="zones" title="Zonas y cobertura">
					<div className="zone-list">
						{zones.map((zone) => (
							<Card className={`zone-row${zone.active ? "" : " is-inactive"}`} key={zone._id}>
								<Card.Body>
									<div className="zone-row__identity">
										<span className="zone-row__dot" />
										<div>
											<h2>{zone.name}</h2>
											<p>{zone.description || "Sin descripción"}</p>
										</div>
										<Badge bg={zone.active ? "success" : "secondary"}>{zone.active ? "Activa" : "Inactiva"}</Badge>
									</div>
									<div className="zone-row__details">
										<div><span>DÍAS</span><strong>{zone.deliveryDays.map((day) => DAY_NAMES[day]).join(", ")}</strong></div>
										<div><span>BARRIOS / CP</span><strong>{[...zone.neighborhoods, ...zone.postalCodes].join(", ") || "Sin cobertura definida"}</strong></div>
									</div>
									<div className="zone-row__actions">
										<Button size="sm" variant="outline-primary" onClick={() => setEditing(zone)}>Editar</Button>
										{zone.active ? (
											<Button size="sm" variant="outline-danger" onClick={() => setDeactivating(zone)}>Desactivar</Button>
										) : (
											<>
												<Button
													size="sm"
													variant="outline-secondary"
													className="me-1"
													onClick={() => updateZone.mutate(
														{ id: zone._id, changes: { active: true } },
														{ onSuccess: () => setNotice(`${zone.name} quedó activa.`) },
													)}
												>
													Activar
												</Button>
												<Button
													size="sm"
													variant="outline-danger"
													onClick={() => {
														deleteZone.reset();
														setDeletePassword("");
														setToDelete(zone);
													}}
												>
													Eliminar definitivamente
												</Button>
											</>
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
						setNotice(message);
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
			<ConfirmModal
				show={Boolean(toDelete)}
				title="Eliminar zona definitivamente"
				confirmLabel="Eliminar definitivamente"
				pending={deleteZone.isPending}
				error={deleteZone.isError ? (deleteZone.error instanceof ApiError ? deleteZone.error.message : "No se pudo eliminar la zona.") : null}
				onCancel={() => {
					deleteZone.reset();
					setToDelete(null);
					setDeletePassword("");
				}}
				onConfirm={confirmDelete}
			>
				<p>Esta acción no se puede deshacer. Si hay pedidos asociados, la zona quedará oculta y pendiente de mantenimiento.</p>
				<p><strong>{toDelete?.name}</strong></p>
				<Form.Group controlId="zone-delete-password">
					<Form.Label>Confirmá tu contraseña de administrador</Form.Label>
					<Form.Control
						type="password"
						autoComplete="current-password"
						value={deletePassword}
						onChange={(event) => setDeletePassword(event.target.value)}
						minLength={8}
						maxLength={72}
					/>
				</Form.Group>
			</ConfirmModal>
		</div>
	);
}

interface OrderCardProps {
	order: Order;
	zones: Zone[];
	onAssign: (orderId: string, zoneId: string) => void;
	onStatus: (order: Order, status: DeliveryStatus) => void;
	onSchedule: (order: Order, scheduledAt: string) => void;
	pending: boolean;
}

function OrderCard({ order, zones, onAssign, onStatus, onSchedule, pending }: OrderCardProps) {
	const [scheduledAt, setScheduledAt] = useState("");
	const delivery = deliveryOf(order);
	const currentStatus = delivery?.status ?? "IN_PREPARATION";
	const currentIndex = STATUS_NEXT.indexOf(currentStatus);
	const zoneName = zoneNameOf(order);
	const zoneId = zoneIdOf(order);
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
				<Form.Select
					size="sm"
					aria-label={`Asignar zona al pedido ${order._id}`}
					value={zoneId ?? ""}
					disabled={pending}
					onChange={(event) => onAssign(order._id, event.target.value)}
				>
					<option value="">Sin zona — asignar</option>
					{zones.map((zone) => <option key={zone._id} value={zone._id}>{zone.name}</option>)}
				</Form.Select>
				{zoneName && !zoneId && <small>{zoneName}</small>}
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
