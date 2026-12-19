import { Alert, Button, Modal, Placeholder, Table } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useCouponImpact } from "@/api/hooks/useCoupons";
import type { Coupon } from "@/api/services/coupons.service";
import { formatMoney, PAYMENT_LABEL } from "./couponUtils";

interface Props {
	coupon: Coupon | null;
	onClose: () => void;
}

// Pedidos que usaron el cupón, separados por forma de pago.
export function CouponImpactModal({ coupon, onClose }: Props) {
	const impact = useCouponImpact(coupon?._id ?? null);

	return (
		<Modal show={Boolean(coupon)} onHide={onClose} centered>
			<Modal.Header closeButton>
				<Modal.Title as="h2" className="h5">
					Impacto de {coupon?.name}
				</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{impact.isPending && (
					<Placeholder as="div" animation="glow" aria-label="Cargando impacto">
						<Placeholder xs={12} className="py-4" />
					</Placeholder>
				)}
				{impact.isError && (
					<Alert variant="danger" role="alert">
						{impact.error instanceof ApiError ? impact.error.message : "No se pudo cargar el impacto."}
					</Alert>
				)}
				{impact.data && (
					<>
						<p className="mb-2">
							Usos registrados: <strong>{impact.data.usedCount}</strong>
						</p>
						<div className="table-responsive">
							<Table size="sm" className="align-middle mb-2">
								<thead>
									<tr>
										<th>Forma de pago</th>
										<th className="text-end">Pedidos</th>
										<th className="text-end">Pagados</th>
										<th className="text-end">Cancelados</th>
										<th className="text-end">Ingresos</th>
									</tr>
								</thead>
								<tbody>
									{(["CASH", "DIRECT_WIRE"] as const).map((method) => (
										<tr key={method}>
											<td>{PAYMENT_LABEL[method]}</td>
											<td className="text-end">{impact.data[method].orders}</td>
											<td className="text-end">{impact.data[method].paidOrders}</td>
											<td className="text-end">{impact.data[method].cancelledOrders}</td>
											<td className="text-end">{formatMoney(impact.data[method].revenue)}</td>
										</tr>
									))}
								</tbody>
							</Table>
						</div>
						<p className="small text-body-secondary mb-0">
							Los ingresos suman el total de los pedidos no cancelados que usaron este cupón.
						</p>
					</>
				)}
			</Modal.Body>
			<Modal.Footer>
				<Button variant="outline-secondary" onClick={onClose}>
					Cerrar
				</Button>
			</Modal.Footer>
		</Modal>
	);
}