import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Container, Form, Modal, Spinner, Table } from "react-bootstrap";
import { useOrders, useUpdatePaymentStatus } from "@/api/hooks/useOrders";
import type { Order, PaymentStatus } from "@/api/types";
import { PaymentStatusBadge } from "@/components/payment/PaymentStatusBadge";
import { ReceiptActions } from "@/components/payment/ReceiptActions";
import { useAuthStore } from "@/store/auth.store";
import { formatPrice } from "@/utils/format";
import { PAYMENT_METHOD_LABEL, paymentMethodOf, paymentStatusOf } from "@/utils/payment";
import { customer, date, email } from "./orders/orderUtils";

const QUEUE: PaymentStatus[] = ["PENDING", "RECEIPT_SENT", "IN_REVIEW"];
const statusLabel: Record<PaymentStatus, string> = {
	PENDING: "Pago pendiente",
	RECEIPT_SENT: "Comprobante enviado",
	IN_REVIEW: "En revisión",
	APPROVED: "Aprobado",
	REJECTED: "Rechazado",
	CANCELLED: "Cancelado",
};

export function AdminPaymentsPage() {
	const orders = useOrders();
	const [status, setStatus] = useState<PaymentStatus | "ALL">("ALL");
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState<Order | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	const queue = useMemo(() => {
		const text = search.trim().toLowerCase();
		return (orders.data ?? []).filter((order) => {
			const current = paymentStatusOf(order);
			if (status === "ALL" ? !QUEUE.includes(current) : current !== status) return false;
			return !text || `${customer(order)} ${email(order)} ${order._id}`.toLowerCase().includes(text);
		});
	}, [orders.data, search, status]);

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
				<div>
					<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
						Finanzas / Revisiones
					</p>
					<h1 className="h2 mb-1">Pagos</h1>
					<p className="text-body-secondary mb-0">Revisá cobros y comprobantes sin confirmar automáticamente.</p>
				</div>
				<Badge bg="dark" className="fs-6 fw-normal px-3 py-2">
					{queue.length} {queue.length === 1 ? "pendiente" : "pendientes"}
				</Badge>
			</div>

			{notice && (
				<Alert variant="success" dismissible onClose={() => setNotice(null)} role="status">
					{notice}
				</Alert>
			)}

			<Card className="border mb-3">
				<Card.Body className="d-flex flex-column flex-sm-row gap-2">
					<Form.Control
						type="search"
						placeholder="Pedido, cliente o email"
						aria-label="Buscar pagos"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
					/>
					<Form.Select
						aria-label="Estado del pago"
						value={status}
						onChange={(event) => setStatus(event.target.value as PaymentStatus | "ALL")}
						style={{ maxWidth: 220 }}
					>
						<option value="ALL">Todos los pendientes</option>
						<option value="PENDING">Pago pendiente</option>
						<option value="RECEIPT_SENT">Comprobante enviado</option>
						<option value="IN_REVIEW">En revisión</option>
					</Form.Select>
				</Card.Body>
			</Card>

			{orders.isPending && (
				<div className="text-center py-5"><Spinner animation="border" role="status" /></div>
			)}
			{orders.isError && (
				<Alert variant="danger">
					No pudimos cargar los pagos. {orders.error.message}{" "}
					<Button size="sm" variant="outline-danger" onClick={() => void orders.refetch()}>Reintentar</Button>
				</Alert>
			)}
			{orders.data && queue.length === 0 && (
				<Alert variant="light" className="text-center py-4 mb-0">
					No hay pagos pendientes para esta selección.
				</Alert>
			)}
			{queue.length > 0 && (
				<Table responsive hover className="align-middle">
					<thead>
						<tr>
							<th>Pedido / fecha</th>
							<th>Cliente</th>
							<th>Método</th>
							<th>Estado</th>
							<th className="text-end">Total</th>
							<th className="text-end">Acción</th>
						</tr>
					</thead>
					<tbody>
						{queue.map((order) => (
							<tr key={order._id}>
								<td>
									<strong className="font-monospace">#{order._id.slice(-6).toUpperCase()}</strong>
									<div className="small text-body-secondary">{date(order.createdAt)}</div>
								</td>
								<td>
									<div>{customer(order)}</div>
									<div className="small text-body-secondary">{email(order)}</div>
								</td>
								<td>{PAYMENT_METHOD_LABEL[paymentMethodOf(order)]}</td>
								<td><PaymentStatusBadge status={paymentStatusOf(order)} /></td>
								<td className="text-end text-nowrap fw-semibold">{formatPrice(order.total, order.currency)}</td>
								<td className="text-end">
									<Button size="sm" variant="outline-primary" onClick={() => setSelected(order)}>
										Revisar
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</Table>
			)}

			{selected && (
				<PaymentReviewModal
					order={selected}
					onClose={() => setSelected(null)}
					onSaved={(message) => {
						setNotice(message);
						setSelected(null);
						void orders.refetch();
					}}
				/>
			)}
		</Container>
	);
}

export default AdminPaymentsPage;

function PaymentReviewModal({
	order,
	onClose,
	onSaved,
}: {
	order: Order;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const review = useUpdatePaymentStatus();
	const isMasterAdmin = useAuthStore((state) => state.user?.role === "MASTER_ADMIN");
	const [reason, setReason] = useState(order.payment_rejection_reason ?? "");
	const [confirmReject, setConfirmReject] = useState(false);
	const status = paymentStatusOf(order);
	const method = paymentMethodOf(order);

	const submit = (paymentStatus: "IN_REVIEW" | "APPROVED" | "REJECTED") => {
		if (paymentStatus === "REJECTED" && reason.trim().length < 3) return;
		review.mutate(
			{
				id: order._id,
				input: { paymentStatus, reason: reason.trim() || undefined },
			},
			{
				onSuccess: () => {
					const message =
						paymentStatus === "APPROVED"
							? "Pago aprobado."
							: paymentStatus === "REJECTED"
								? "Pago rechazado y motivo registrado."
								: "Pago pasado a revisión.";
					onSaved(message);
				},
			},
		);
	};

	return (
		<Modal show onHide={review.isPending ? undefined : onClose} size="lg" centered>
			<Modal.Header closeButton={!review.isPending}>
				<Modal.Title as="h2" className="h5">
					Revisar pago #{order._id.slice(-6).toUpperCase()}
				</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{review.isError && <Alert variant="danger">{review.error.message}</Alert>}
				<div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
					<div>
						<div className="fw-semibold">{customer(order)}</div>
						<div className="small text-body-secondary">{email(order)}</div>
					</div>
					<div className="text-end">
						<div className="fw-bold">{formatPrice(order.total, order.currency)}</div>
						<div className="small text-body-secondary">
							{PAYMENT_METHOD_LABEL[method]} · {date(order.createdAt)}
						</div>
					</div>
				</div>

				<div className="d-flex align-items-center gap-2 mb-3">
					<PaymentStatusBadge status={status} />
					{order.receipt && <Badge bg="light" text="dark" className="border">Comprobante adjunto</Badge>}
				</div>

				{order.receipt ? (
					<div className="mb-3">
						<ReceiptActions order={order} canRemove={isMasterAdmin} />
					</div>
				) : (
					<Alert variant="light" className="small">
						Sin comprobante adjunto.{" "}
						{method === "CASH"
							? "Podés confirmar el cobro administrativamente."
							: "Verificá DIRECT_WIRE por el medio acordado antes de aprobar."}
					</Alert>
				)}

				<Form.Group className="mb-3">
					<Form.Label>Motivo de revisión o rechazo</Form.Label>
					<Form.Control
						as="textarea"
						rows={3}
						value={reason}
						onChange={(event) => setReason(event.target.value)}
						disabled={review.isPending}
						placeholder="Visible al cliente si rechazás o solicitás reemplazo."
					/>
				</Form.Group>

				{order.payment_history && order.payment_history.length > 0 && (
					<>
						<h3 className="h6">Historial de revisión</h3>
						<ul className="small text-body-secondary mb-0">
							{order.payment_history.map((event, index) => (
								<li key={`${event.at}-${index}`}>
									<strong>{date(event.at)}</strong>
									{" · "}
									{event.reviewerName ?? event.by}
									{" · "}
									{event.from ? `${statusLabel[event.from]} → ` : ""}{statusLabel[event.to]}
									{event.reason ? ` · ${event.reason}` : ""}
								</li>
							))}
						</ul>
					</>
				)}
			</Modal.Body>
			<Modal.Footer className="flex-wrap">
				<Button variant="outline-secondary" onClick={onClose} disabled={review.isPending}>Cerrar</Button>
				{status !== "IN_REVIEW" && order.receipt && (
					<Button variant="outline-info" disabled={review.isPending} onClick={() => submit("IN_REVIEW")}>
						Pasar a revisión
					</Button>
				)}
				<Button
					variant="outline-danger"
					disabled={review.isPending}
					onClick={() => setConfirmReject(true)}
				>
					Solicitar reemplazo / rechazar
				</Button>
				{confirmReject ? (
					<Button
						variant="danger"
						disabled={review.isPending || reason.trim().length < 3}
						onClick={() => submit("REJECTED")}
					>
						Confirmar rechazo
					</Button>
				) : (
					<Button variant="success" disabled={review.isPending} onClick={() => submit("APPROVED")}>
						Aprobar pago
					</Button>
				)}
			</Modal.Footer>
		</Modal>
	);
}
