import { useState } from "react";
import { Alert, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { useInquiry, useUpdateInquiry } from "@/api/hooks/useInquiries";
import { inquiriesService } from "@/api/services/inquiries.service";
import type { AvailabilityWindow, InquiryAttachment, InquiryStatus } from "@/api/types";
import { INQUIRY_STATUS, INQUIRY_TYPE, dateOnly, dateTime } from "./inquiryUtils";
import { InquiryStatusBadge } from "./InquiryStatusBadge";

function Field({ label, value }: { label: string; value: string }) {
	return (
		<div className="mb-3">
			<div className="small text-body-secondary">{label}</div>
			<div className="fw-semibold">{value}</div>
		</div>
	);
}

function toDateTimeLocal(value?: string) {
	if (!value) return "";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoString(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	return date.toISOString();
}

function InquiryEditor({
	inquiry,
	onClose,
}: {
	inquiry: {
		_id: string;
		name: string;
		email: string;
		phone?: string;
		type: "GENERAL" | "VISIT";
		preferredDate?: string;
		preferredTime?: string;
		availabilityWindows?: AvailabilityWindow[];
		scheduledVisitAt?: string;
		message: string;
		status: InquiryStatus;
		notes: string;
		attachments?: InquiryAttachment[];
		createdAt: string;
	};
	onClose: () => void;
}) {
	const update = useUpdateInquiry();
	const [status, setStatus] = useState<InquiryStatus>(inquiry.status);
	const [notes, setNotes] = useState(inquiry.notes ?? "");
	const [scheduledVisitAt, setScheduledVisitAt] = useState(toDateTimeLocal(inquiry.scheduledVisitAt));
	const [saved, setSaved] = useState(false);
	const [attachmentError, setAttachmentError] = useState<string | null>(null);

	const handleAttachment = async (index: number, name: string, preview: boolean) => {
		setAttachmentError(null);
		const previewWindow = preview ? window.open("", "_blank") : null;
		try {
			const blob = await inquiriesService.downloadAttachment(inquiry._id, index);
			const url = URL.createObjectURL(blob);
			if (previewWindow) {
				previewWindow.location.href = url;
			} else {
				const anchor = document.createElement("a");
				anchor.href = url;
				anchor.download = name;
				anchor.click();
				URL.revokeObjectURL(url);
			}
		} catch {
			previewWindow?.close();
			setAttachmentError("No pudimos abrir o descargar el archivo adjunto.");
		}
	};

	const handleSave = async () => {
		setSaved(false);
		const changes: { status?: InquiryStatus; notes?: string; scheduledVisitAt?: string | null } = {};
		if (status !== inquiry.status) changes.status = status;
		if (notes !== (inquiry.notes ?? "")) changes.notes = notes;
		const originalScheduled = toDateTimeLocal(inquiry.scheduledVisitAt);
		if (scheduledVisitAt !== originalScheduled) {
			const iso = toIsoString(scheduledVisitAt);
			if (iso) changes.scheduledVisitAt = iso;
			else if (!scheduledVisitAt && originalScheduled) changes.scheduledVisitAt = null;
		}
		if (Object.keys(changes).length === 0) {
			setSaved(true);
			return;
		}
		try {
			await update.mutateAsync({ id: inquiry._id, changes });
			setSaved(true);
		} catch {
			setSaved(false);
		}
	};

	const handleCancelVisit = async () => {
		setSaved(false);
		try {
			await update.mutateAsync({ id: inquiry._id, changes: { scheduledVisitAt: null } });
			setScheduledVisitAt("");
			setSaved(true);
		} catch {
			setSaved(false);
		}
	};

	return (
		<>
			<Modal.Body>
				{update.isError && <Alert variant="danger">No pudimos guardar los cambios. {update.error.message}</Alert>}
				{saved && !update.isError && <Alert variant="success">Cambios guardados.</Alert>}
				<Row className="g-3">
					<Col md={6}>
						<Field label="Nombre" value={inquiry.name} />
						<Field label="Email" value={inquiry.email} />
						<Field label="Teléfono" value={inquiry.phone || "Sin teléfono"} />
						<Field label="Tipo" value={INQUIRY_TYPE[inquiry.type]} />
					</Col>
					<Col md={6}>
						<div className="mb-3">
							<div className="small text-body-secondary">Estado actual</div>
							<div className="mt-1"><InquiryStatusBadge status={status} /></div>
						</div>
						<Field label="Fecha de creación" value={dateTime(inquiry.createdAt)} />
						<Field label="Fecha preferida" value={dateOnly(inquiry.preferredDate)} />
						<Field label="Horario preferido" value={inquiry.preferredTime || "Sin definir"} />
						{inquiry.availabilityWindows && inquiry.availabilityWindows.length > 0 && (
							<div className="mb-3">
								<div className="small text-body-secondary">Opciones de disponibilidad</div>
								<div className="fw-semibold">
									{inquiry.availabilityWindows.map((window) =>
										`${dateOnly(window.date)} · ${window.timeFrom} a ${window.timeTo}`,
									).join(" | ")}
								</div>
							</div>
						)}
					</Col>
					<Col xs={12}>
						<div className="small text-body-secondary">Mensaje</div>
						<p className="mb-0 border rounded p-3 bg-body-tertiary" style={{ whiteSpace: "pre-wrap" }}>
							{inquiry.message}
						</p>
					</Col>
					{inquiry.attachments && inquiry.attachments.length > 0 && (
						<Col xs={12}>
							<div className="small text-body-secondary mb-2">Archivos adjuntos</div>
							{attachmentError && <Alert variant="danger">{attachmentError}</Alert>}
							<div className="d-flex flex-column gap-2">
								{inquiry.attachments.map((attachment, index) => {
									const isImage = attachment.mimeType.startsWith("image/");
									return (
										<div key={`${attachment.displayName}-${index}`} className="d-flex align-items-center gap-2">
											<span className="text-truncate">{attachment.displayName}</span>
											{isImage && (
												<Button
													size="sm"
													variant="outline-secondary"
													onClick={() => void handleAttachment(index, attachment.displayName, true)}
												>
													Previsualizar
												</Button>
											)}
											<Button
												size="sm"
												variant="outline-primary"
												onClick={() => void handleAttachment(index, attachment.displayName, false)}
											>
												Descargar
											</Button>
										</div>
									);
								})}
							</div>
						</Col>
					)}
					<Col md={6}>
						<Form.Group controlId="inquiry-status">
							<Form.Label>Estado</Form.Label>
							<Form.Select value={status} onChange={(e) => { setStatus(e.target.value as InquiryStatus); setSaved(false); }}>
								{(Object.entries(INQUIRY_STATUS) as [InquiryStatus, { label: string }][]).map(([key, meta]) => (
									<option key={key} value={key}>{meta.label}</option>
								))}
							</Form.Select>
						</Form.Group>
					</Col>
					<Col md={6}>
						<Form.Group controlId="inquiry-scheduled-visit">
							<Form.Label>Visita programada</Form.Label>
							<div className="d-flex gap-2">
								<Form.Control
									type="datetime-local"
									value={scheduledVisitAt}
									onChange={(e) => { setScheduledVisitAt(e.target.value); setSaved(false); }}
								/>
								<Button
									variant="outline-danger"
									onClick={() => void handleCancelVisit()}
									disabled={update.isPending || (!scheduledVisitAt && !inquiry.scheduledVisitAt)}
								>
									Cancelar visita
								</Button>
							</div>
						</Form.Group>
					</Col>
					<Col xs={12}>
						<Form.Group controlId="inquiry-notes">
							<Form.Label>Notas internas</Form.Label>
							<Form.Control
								as="textarea"
								rows={4}
								value={notes}
								placeholder="Agregá notas internas para el equipo"
								onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
							/>
						</Form.Group>
					</Col>
				</Row>
			</Modal.Body>
			<Modal.Footer>
				<Button variant="outline-secondary" onClick={onClose} disabled={update.isPending}>Cerrar</Button>
				<Button variant="primary" onClick={() => void handleSave()} disabled={update.isPending}>
					{update.isPending ? "Guardando..." : "Guardar cambios"}
				</Button>
			</Modal.Footer>
		</>
	);
}

export function InquiryDetailModal({ inquiryId, onClose }: { inquiryId: string; onClose: () => void }) {
	const inquiry = useInquiry(inquiryId);

	return (
		<Modal show onHide={onClose} size="lg" centered>
			<Modal.Header closeButton>
				<Modal.Title className="h5">Detalle de consulta</Modal.Title>
			</Modal.Header>
			{inquiry.isPending ? (
				<Modal.Body><div className="text-center py-4"><Spinner animation="border" role="status" /></div></Modal.Body>
			) : inquiry.isError ? (
				<Modal.Body><Alert variant="danger" className="mb-0">No pudimos cargar la consulta. {inquiry.error.message}</Alert></Modal.Body>
			) : inquiry.data ? (
				<InquiryEditor key={inquiry.data._id + inquiry.data.updatedAt} inquiry={inquiry.data} onClose={onClose} />
			) : null}
		</Modal>
	);
}
