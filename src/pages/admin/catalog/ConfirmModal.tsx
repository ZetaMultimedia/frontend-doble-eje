import type { ReactNode } from "react";
import { Alert, Button, Modal, Spinner } from "react-bootstrap";

interface ConfirmModalProps {
	show: boolean;
	title: string;
	children: ReactNode;
	confirmLabel: string;
	confirmVariant?: "danger" | "primary";
	pending?: boolean;
	error?: string | null;
	onConfirm: () => void;
	onCancel: () => void;
}

// Confirmation for destructive actions (delete a product or a category).
export function ConfirmModal({
	show,
	title,
	children,
	confirmLabel,
	confirmVariant = "danger",
	pending = false,
	error,
	onConfirm,
	onCancel,
}: ConfirmModalProps) {
	return (
		<Modal show={show} onHide={pending ? undefined : onCancel} centered>
			<Modal.Header closeButton={!pending}>
				<Modal.Title as="h2" className="h5">
					{title}
				</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{children}
				{error && (
					<Alert variant="danger" className="mt-3 mb-0" role="alert">
						{error}
					</Alert>
				)}
			</Modal.Body>
			<Modal.Footer>
				<Button variant="outline-secondary" onClick={onCancel} disabled={pending}>
					Cancelar
				</Button>
				<Button variant={confirmVariant} onClick={onConfirm} disabled={pending}>
					{pending && <Spinner size="sm" className="me-2" aria-hidden="true" />}
					{confirmLabel}
				</Button>
			</Modal.Footer>
		</Modal>
	);
}
