import { Alert, Modal, Spinner } from "react-bootstrap";
import { useInquiry } from "@/api/hooks/useInquiries";
import type { Inquiry } from "@/api/types";
import { INQUIRY_TYPE, dateOnly, dateTime } from "./inquiryUtils";
import { InquiryStatusBadge } from "./InquiryStatusBadge";

function Field({ label, value }: { label: string; value: string }) {
	return (
		<div className="mb-3">
			<div className="small text-body-secondary">{label}</div>
			<div className="fw-semibold">{value}</div>
		</div>
	);
}

function DetailContent({ inquiry }: { inquiry: Inquiry }) {
	return (
		<div className="row g-3">
			<div className="col-md-6">
				<Field label="Nombre" value={inquiry.name} />
				<Field label="Email" value={inquiry.email} />
				<Field label="Teléfono" value={inquiry.phone || "Sin teléfono"} />
				<Field label="Tipo" value={INQUIRY_TYPE[inquiry.type]} />
			</div>
			<div className="col-md-6">
				<div className="mb-3">
					<div className="small text-body-secondary">Estado</div>
					<div className="mt-1"><InquiryStatusBadge status={inquiry.status} /></div>
				</div>
				<Field label="Fecha de creación" value={dateTime(inquiry.createdAt)} />
				<Field label="Fecha preferida" value={dateOnly(inquiry.preferredDate)} />
				<Field label="Horario preferido" value={inquiry.preferredTime || "Sin definir"} />
				<Field label="Visita programada" value={dateTime(inquiry.scheduledVisitAt)} />
			</div>
			<div className="col-12">
				<div className="small text-body-secondary">Mensaje</div>
				<p className="mb-0 border rounded p-3 bg-body-tertiary" style={{ whiteSpace: "pre-wrap" }}>
					{inquiry.message}
				</p>
			</div>
			<div className="col-12">
				<div className="small text-body-secondary">Notas internas</div>
				<p className="mb-0 border rounded p-3" style={{ whiteSpace: "pre-wrap" }}>
					{inquiry.notes || "Sin notas internas."}
				</p>
			</div>
		</div>
	);
}

export function InquiryDetailModal({ inquiryId, onClose }: { inquiryId: string; onClose: () => void }) {
	const inquiry = useInquiry(inquiryId);

	return (
		<Modal show onHide={onClose} size="lg" centered>
			<Modal.Header closeButton>
				<Modal.Title className="h5">Detalle de consulta</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				{inquiry.isPending ? (
					<div className="text-center py-4"><Spinner animation="border" role="status" /></div>
				) : inquiry.isError ? (
					<Alert variant="danger" className="mb-0">
						No pudimos cargar la consulta. {inquiry.error.message}
					</Alert>
				) : inquiry.data ? (
					<DetailContent inquiry={inquiry.data} />
				) : null}
			</Modal.Body>
		</Modal>
	);
}
