import { useId, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import { useUploadReceipt } from "@/api/hooks/useOrders";
import { ApiError } from "@/api/errors";
import { RECEIPT_MAX_MB, RECEIPT_TYPES } from "@/config/payment";
import { receiptProblem } from "@/utils/payment";

function uploadErrorMessage(error: unknown) {
	if (!(error instanceof ApiError) || error.isNetworkError) {
		return "No pudimos subir el comprobante. Revisá tu conexión y probá de nuevo.";
	}
	if (error.status === 404) {
		// The upload endpoint arrives with 53 - endpoint/payment-receipts.
		return "Todavía no podemos recibir comprobantes desde la web. Guardalo y subilo más tarde desde Mis compras.";
	}
	if (error.status === 413) return `El archivo supera los ${RECEIPT_MAX_MB} MB.`;
	return error.message;
}

// Optional for both payment methods.
export function ReceiptUpload({ orderId, resend = false }: { orderId: string; resend?: boolean }) {
	const inputId = useId();
	const upload = useUploadReceipt();
	const [file, setFile] = useState<File | null>(null);
	const [problem, setProblem] = useState<string | null>(null);

	if (upload.isSuccess) {
		return (
			<Alert variant="success" className="mb-0">
				Recibimos tu comprobante. Te avisamos cuando revisemos el pago.
			</Alert>
		);
	}

	const choose = (selected: File | undefined) => {
		upload.reset();
		setFile(selected ?? null);
		setProblem(selected ? receiptProblem(selected) : null);
	};

	return (
		<Form
			onSubmit={(event) => {
				event.preventDefault();
				if (file && !problem) upload.mutate({ id: orderId, file });
			}}
			noValidate
		>
			<Form.Group controlId={inputId} className="mb-2">
				<Form.Label className="fw-semibold">
					{resend ? "Enviar un nuevo comprobante" : "Comprobante de pago (opcional)"}
				</Form.Label>
				<Form.Control
					type="file"
					accept={RECEIPT_TYPES.join(",")}
					isInvalid={Boolean(problem)}
					disabled={upload.isPending}
					onChange={(event) => choose((event.target as HTMLInputElement).files?.[0])}
				/>
				<Form.Control.Feedback type="invalid">{problem}</Form.Control.Feedback>
				<Form.Text>Imagen o PDF, hasta {RECEIPT_MAX_MB} MB.</Form.Text>
			</Form.Group>
			{upload.isError && (
				<Alert variant="danger" className="py-2 small">
					{uploadErrorMessage(upload.error)}
				</Alert>
			)}
			<Button type="submit" variant="outline-primary" size="sm" disabled={!file || Boolean(problem) || upload.isPending}>
				{upload.isPending ? (
					<>
						<Spinner size="sm" aria-hidden="true" className="me-2" />
						Subiendo…
					</>
				) : (
					"Enviar comprobante"
				)}
			</Button>
		</Form>
	);
}
