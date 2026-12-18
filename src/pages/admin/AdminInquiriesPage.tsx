import { useState } from "react";
import { Alert, Button, Col, Container, Form, Row, Spinner, Table } from "react-bootstrap";
import { useInquiries } from "@/api/hooks/useInquiries";
import type { InquiryStatus, InquiryType } from "@/api/types";
import { InquiryDetailModal } from "./inquiries/InquiryDetailModal";
import { InquiryStatusBadge } from "./inquiries/InquiryStatusBadge";
import { INQUIRY_STATUS, INQUIRY_TYPE, dateTime } from "./inquiries/inquiryUtils";

const PAGE_SIZE = 10;

export function AdminInquiriesPage() {
	const [status, setStatus] = useState<InquiryStatus | "">("");
	const [type, setType] = useState<InquiryType | "">("");
	const [page, setPage] = useState(1);
	const [selectedId, setSelectedId] = useState<string | null>(null);

	const inquiries = useInquiries({
		page,
		limit: PAGE_SIZE,
		status: status || undefined,
		type: type || undefined,
	});

	const items = inquiries.data?.items ?? [];
	const totalPages = inquiries.data?.totalPages ?? 1;

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
				<div>
					<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
						Panel / Consultas
					</p>
					<h1 className="h2 mb-0">Consultas</h1>
				</div>
			</div>

			<Row className="g-2 mb-3">
				<Col md={4}>
					<Form.Select
						aria-label="Tipo de consulta"
						value={type}
						onChange={(e) => {
							setType(e.target.value as InquiryType | "");
							setPage(1);
						}}
					>
						<option value="">Todos los tipos</option>
						{(Object.entries(INQUIRY_TYPE) as [InquiryType, string][]).map(([key, label]) => (
							<option key={key} value={key}>{label}</option>
						))}
					</Form.Select>
				</Col>
				<Col md={4}>
					<Form.Select
						aria-label="Estado de consulta"
						value={status}
						onChange={(e) => {
							setStatus(e.target.value as InquiryStatus | "");
							setPage(1);
						}}
					>
						<option value="">Todos los estados</option>
						{(Object.entries(INQUIRY_STATUS) as [InquiryStatus, { label: string }][]).map(([key, meta]) => (
							<option key={key} value={key}>{meta.label}</option>
						))}
					</Form.Select>
				</Col>
				<Col md={4} className="d-flex align-items-center justify-content-md-end">
					<span className="small text-body-secondary">
						{inquiries.data ? `${inquiries.data.total} consulta${inquiries.data.total === 1 ? "" : "s"}` : " "}
					</span>
				</Col>
			</Row>

			{inquiries.isPending ? (
				<div className="text-center py-5"><Spinner animation="border" role="status" /></div>
			) : inquiries.isError ? (
				<Alert variant="danger">
					No pudimos cargar las consultas. {inquiries.error.message}{" "}
					<Button size="sm" variant="outline-danger" onClick={() => void inquiries.refetch()}>Reintentar</Button>
				</Alert>
			) : items.length === 0 ? (
				<p className="text-center text-body-secondary border rounded py-5">
					{status || type ? "Ninguna consulta coincide con los filtros." : "Todavía no hay consultas."}
				</p>
			) : (
				<>
					<Table responsive hover className="align-middle">
						<thead>
							<tr>
								<th>Fecha</th>
								<th>Nombre</th>
								<th>Email</th>
								<th>Tipo</th>
								<th>Estado</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{items.map((inquiry) => (
								<tr key={inquiry._id}>
									<td className="text-nowrap">{dateTime(inquiry.createdAt)}</td>
									<td>{inquiry.name}</td>
									<td>{inquiry.email}</td>
									<td>{INQUIRY_TYPE[inquiry.type]}</td>
									<td><InquiryStatusBadge status={inquiry.status} /></td>
									<td className="text-end">
										<Button size="sm" variant="outline-primary" onClick={() => setSelectedId(inquiry._id)}>
											Ver detalle
										</Button>
									</td>
								</tr>
							))}
						</tbody>
					</Table>

					<div className="d-flex justify-content-between align-items-center gap-2">
						<Button
							variant="outline-secondary"
							size="sm"
							disabled={page <= 1 || inquiries.isFetching}
							onClick={() => setPage((current) => Math.max(1, current - 1))}
						>
							Anterior
						</Button>
						<span className="small text-body-secondary">
							Página {inquiries.data?.page ?? page} de {totalPages}
						</span>
						<Button
							variant="outline-secondary"
							size="sm"
							disabled={page >= totalPages || inquiries.isFetching}
							onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
						>
							Siguiente
						</Button>
					</div>
				</>
			)}

			{selectedId && <InquiryDetailModal inquiryId={selectedId} onClose={() => setSelectedId(null)} />}
		</Container>
	);
}
