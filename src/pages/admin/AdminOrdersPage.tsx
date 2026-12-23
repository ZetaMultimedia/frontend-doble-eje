import { useState } from "react";
import { Alert, Button, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { useOrders } from "@/api/hooks/useOrders";
import { useUpdateShipping } from "@/api/hooks/useShipping";
import { formatPrice } from "@/utils/format";
import { ManualOrderModal } from "./orders/ManualOrderModal";
import { OrderDetailModal } from "./orders/OrderDetailModal";
import { STATUS, customer, date, email } from "./orders/orderUtils";
import { StatusBadge } from "./orders/StatusBadge";

export function AdminOrdersPage() {
	const orders = useOrders();
	const [status, setStatus] = useState("");
	const [search, setSearch] = useState("");
	const [from, setFrom] = useState("");
	const [to, setTo] = useState("");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);
	const [scheduleOrderId, setScheduleOrderId] = useState<string | null>(null);
	const [scheduledAt, setScheduledAt] = useState("");
	const updateShipping = useUpdateShipping();

	const text = search.trim().toLowerCase();
	const visible = (orders.data ?? []).filter((order) => {
		const day = new Date(order.createdAt).toLocaleDateString("en-CA");
		return (
			(!status || order.status === status) &&
			(!text || `${customer(order)} ${email(order)}`.toLowerCase().includes(text)) &&
			(!from || day >= from) &&
			(!to || day <= to)
		);
	});
	const selected = orders.data?.find((order) => order._id === selectedId);
	const scheduleOrder = orders.data?.find((order) => order._id === scheduleOrderId);
	const pending = orders.data?.filter((order) => order.status === "PENDING").length ?? 0;

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
				<h1 className="h2 mb-0">Pedidos</h1>
				<Button onClick={() => setCreating(true)}>Cargar pedido manual</Button>
			</div>
			{pending > 0 && (
				<Alert variant="warning" className="d-flex justify-content-between align-items-center">
					Pedidos con pago pendiente: {pending}
					<Button size="sm" variant="outline-dark" onClick={() => setStatus("PENDING")}>Ver pendientes</Button>
				</Alert>
			)}
			<Row className="g-2 mb-3">
				<Col md={3}>
					<Form.Select aria-label="Estado de pago" value={status} onChange={(e) => setStatus(e.target.value)}>
						<option value="">Todos los estados</option>
						{Object.entries(STATUS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
					</Form.Select>
				</Col>
				<Col md={5}>
					<Form.Control type="search" aria-label="Cliente" placeholder="Cliente o email" value={search} onChange={(e) => setSearch(e.target.value)} />
				</Col>
				<Col xs={6} md={2}>
					<Form.Control type="date" aria-label="Desde" value={from} onChange={(e) => setFrom(e.target.value)} />
				</Col>
				<Col xs={6} md={2}>
					<Form.Control type="date" aria-label="Hasta" value={to} onChange={(e) => setTo(e.target.value)} />
				</Col>
			</Row>

			{orders.isPending ? (
				<div className="text-center py-5"><Spinner animation="border" role="status" /></div>
			) : orders.isError ? (
				<Alert variant="danger">
					No pudimos cargar los pedidos. {orders.error.message}{" "}
					<Button size="sm" variant="outline-danger" onClick={() => void orders.refetch()}>Reintentar</Button>
				</Alert>
			) : visible.length === 0 ? (
				<p className="text-center text-body-secondary border rounded py-5">
					{orders.data.length ? "Ningún pedido coincide con los filtros." : "Todavía no hay pedidos."}
				</p>
			) : (
				<Table responsive hover className="align-middle">
					<thead>
						<tr><th>Fecha</th><th>Cliente</th><th>Origen</th><th>Estado</th><th className="text-end">Total</th><th /></tr>
					</thead>
					<tbody>
						{visible.map((order) => (
							<tr key={order._id}>
								<td>{date(order.createdAt)}</td>
								<td>{customer(order)}</td>
								<td>{order.source === "MANUAL" ? "Manual" : "Online"}</td>
								<td><StatusBadge status={order.status} /></td>
								<td className="text-end text-nowrap">{formatPrice(order.total, order.currency)}</td>
								<td className="text-end">
									<Button size="sm" variant="outline-secondary" className="me-1" onClick={() => { setScheduleOrderId(order._id); setScheduledAt(""); }}>
										Programar envío
									</Button>
									<Button size="sm" variant="outline-primary" onClick={() => setSelectedId(order._id)}>Ver detalle</Button>
								</td>
							</tr>
						))}
					</tbody>
				</Table>
			)}
			{selected && <OrderDetailModal key={selected._id} order={selected} onClose={() => setSelectedId(null)} />}
			{creating && <ManualOrderModal onClose={() => setCreating(false)} />}
			<Modal show={Boolean(scheduleOrder)} onHide={() => updateShipping.isPending ? undefined : setScheduleOrderId(null)} centered>
				<Modal.Header closeButton={!updateShipping.isPending}>
					<Modal.Title>Programar envío</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					<p className="mb-3">
						Pedido <strong>#{scheduleOrder?._id.slice(-6).toUpperCase()}</strong>. La fecha se puede definir aunque el pago todavía no esté confirmado.
					</p>
					<Form.Label htmlFor="admin-order-scheduled-at">Fecha y hora de envío</Form.Label>
					<Form.Control
						id="admin-order-scheduled-at"
						type="datetime-local"
						value={scheduledAt}
						onChange={(event) => setScheduledAt(event.target.value)}
					/>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={() => setScheduleOrderId(null)} disabled={updateShipping.isPending}>Cancelar</Button>
					<Button
						onClick={() => {
							if (!scheduleOrderId || !scheduledAt) return;
							updateShipping.mutate(
								{ orderId: scheduleOrderId, changes: { status: "SCHEDULED", scheduledAt: new Date(scheduledAt).toISOString() } },
								{ onSuccess: () => { setScheduleOrderId(null); setScheduledAt(""); } },
							);
						}}
						disabled={!scheduledAt || updateShipping.isPending}
					>
						{updateShipping.isPending ? "Guardando..." : "Programar envío"}
					</Button>
				</Modal.Footer>
			</Modal>
		</Container>
	);
}
