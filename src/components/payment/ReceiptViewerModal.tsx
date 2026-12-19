import { Alert, Button, Modal, Spinner } from "react-bootstrap";
import { useReceiptFile } from "@/api/hooks/useOrders";
import { ApiError } from "@/api/errors";
import type { PaymentReceipt } from "@/api/types";
import { formatFileSize } from "@/utils/payment";

const EXTENSION: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
	"application/pdf": "pdf",
};

function errorMessage(error: unknown) {
	if (error instanceof ApiError && !error.isNetworkError) return error.message;
	return "No pudimos abrir el comprobante. Revisá tu conexión y probá de nuevo.";
}

// Muestra el comprobante a través del backend, que verifica quién lo pide. El archivo
// nunca es accesible por un enlace público.
export function ReceiptViewerModal({
	orderId,
	receipt,
	onClose,
}: {
	orderId: string;
	receipt: PaymentReceipt;
	onClose: () => void;
}) {
	const file = useReceiptFile(orderId);
	const isPdf = receipt.mime_type === "application/pdf";
	const extension = EXTENSION[receipt.mime_type] ?? "bin";

	return (
		<Modal show onHide={onClose} size="lg" centered>
			<Modal.Header closeButton>
				<Modal.Title className="h5">Comprobante de pago</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{file.isPending && (
					<div className="d-flex justify-content-center py-5">
						<Spinner animation="border" role="status">
							<span className="visually-hidden">Cargando comprobante…</span>
						</Spinner>
					</div>
				)}
				{file.isError && <Alert variant="danger" className="mb-0">{errorMessage(file.error)}</Alert>}
				{file.data &&
					(isPdf ? (
						<iframe
							title="Comprobante de pago"
							src={file.data.url}
							className="w-100 border rounded"
							style={{ height: "70vh" }}
						/>
					) : (
						<img
							src={file.data.url}
							alt="Comprobante de pago"
							className="img-fluid d-block mx-auto rounded border"
						/>
					))}
			</Modal.Body>
			<Modal.Footer>
				<span className="me-auto small text-body-secondary">{formatFileSize(receipt.size)}</span>
				{file.data && (
					<a
						className="btn btn-outline-primary btn-sm"
						href={file.data.url}
						download={`comprobante-${orderId}.${extension}`}
					>
						Descargar
					</a>
				)}
				<Button variant="secondary" size="sm" onClick={onClose}>
					Cerrar
				</Button>
			</Modal.Footer>
		</Modal>
	);
}