import { useState } from "react";
import { Alert, Button } from "react-bootstrap";
import { useDeleteReceipt } from "@/api/hooks/useOrders";
import type { Order } from "@/api/types";
import { ReceiptViewerModal } from "./ReceiptViewerModal";

// "Ver comprobante" y, cuando las reglas lo permiten, "Quitar comprobante" (pide
// confirmación antes). Quien lo usa decide canRemove con canRemoveReceipt.
export function ReceiptActions({ order, canRemove }: { order: Order; canRemove: boolean }) {
	const remove = useDeleteReceipt();
	const [viewing, setViewing] = useState(false);
	const [confirming, setConfirming] = useState(false);

	if (!order.receipt) return null;

	return (
		<div className="d-grid gap-2">
			<div className="d-flex flex-wrap gap-2">
				<Button size="sm" variant="outline-primary" onClick={() => setViewing(true)}>
					Ver comprobante
				</Button>
				{canRemove && !confirming && (
					<Button size="sm" variant="outline-danger" onClick={() => setConfirming(true)}>
						Quitar comprobante
					</Button>
				)}
				{canRemove && confirming && (
					<>
						<Button
							size="sm"
							variant="danger"
							disabled={remove.isPending}
							onClick={() => remove.mutate(order._id, { onSettled: () => setConfirming(false) })}
						>
							{remove.isPending ? "Quitando…" : "Confirmar"}
						</Button>
						<Button size="sm" variant="outline-secondary" disabled={remove.isPending} onClick={() => setConfirming(false)}>
							Cancelar
						</Button>
					</>
				)}
			</div>
			{remove.isError && (
				<Alert variant="danger" className="py-2 small mb-0">
					{remove.error.message}
				</Alert>
			)}
			{viewing && (
				<ReceiptViewerModal orderId={order._id} receipt={order.receipt} onClose={() => setViewing(false)} />
			)}
		</div>
	);
}