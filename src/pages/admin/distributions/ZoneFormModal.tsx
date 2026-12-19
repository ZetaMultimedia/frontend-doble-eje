import { useState, type FormEvent } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useCreateZone, useUpdateZone } from "@/api/hooks/useZones";
import type { Zone, ZoneInput } from "@/api/types";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

interface Props {
	zone?: Zone | null;
	onClose: () => void;
	onSaved: (message: string) => void;
}

export function ZoneFormModal({ zone, onClose, onSaved }: Props) {
	const create = useCreateZone();
	const update = useUpdateZone();
	const pending = create.isPending || update.isPending;
	const [name, setName] = useState(zone?.name ?? "");
	const [description, setDescription] = useState(zone?.description ?? "");
	const [neighborhoods, setNeighborhoods] = useState(zone?.neighborhoods.join(", ") ?? "");
	const [postalCodes, setPostalCodes] = useState(zone?.postalCodes.join(", ") ?? "");
	const [deliveryDays, setDeliveryDays] = useState<number[]>(zone?.deliveryDays ?? []);
	const [active, setActive] = useState(zone?.active ?? true);
	const [error, setError] = useState<string | null>(null);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		setError(null);
		if (!name.trim()) {
			setError("Ingresá el nombre de la zona.");
			return;
		}
		if (deliveryDays.length === 0) {
			setError("Seleccioná al menos un día de entrega.");
			return;
		}
		const input: ZoneInput = {
			name: name.trim(),
			description: description.trim() || undefined,
			neighborhoods: neighborhoods.split(",").map((value) => value.trim()).filter(Boolean),
			postalCodes: postalCodes.split(",").map((value) => value.trim()).filter(Boolean),
			deliveryDays,
			active,
		};
		const options = {
			onSuccess: () => onSaved(zone ? `Actualizaste ${input.name}.` : `Creaste ${input.name}.`),
			onError: (cause: unknown) =>
				setError(cause instanceof ApiError ? cause.message : "No se pudo guardar la zona."),
		};
		if (zone) update.mutate({ id: zone._id, changes: input }, options);
		else create.mutate(input, options);
	};

	const toggleDay = (day: number) =>
		setDeliveryDays((current) =>
			current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort(),
		);

	return (
		<Modal show onHide={pending ? undefined : onClose} centered size="lg">
			<Form onSubmit={submit}>
				<Modal.Header closeButton={!pending}>
					<Modal.Title as="h2" className="h5">{zone ? "Editar zona" : "Nueva zona"}</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{error && <Alert variant="danger" role="alert">{error}</Alert>}
					<Row className="g-3">
						<Col md={7}>
							<Form.Group>
								<Form.Label>Nombre</Form.Label>
								<Form.Control value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej.: Centro" />
							</Form.Group>
						</Col>
						<Col md={5} className="d-flex align-items-end">
							<Form.Check
								type="switch"
								id="zone-active"
								label="Zona activa"
								checked={active}
								onChange={(event) => setActive(event.target.checked)}
							/>
						</Col>
						<Col xs={12}>
							<Form.Group>
								<Form.Label>Descripción</Form.Label>
								<Form.Control
									as="textarea"
									rows={2}
									value={description}
									onChange={(event) => setDescription(event.target.value)}
								/>
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group>
								<Form.Label>Barrios</Form.Label>
								<Form.Control
									value={neighborhoods}
									onChange={(event) => setNeighborhoods(event.target.value)}
									placeholder="Centro, Alberdi, Nueva Córdoba"
								/>
								<Form.Text>Separados por comas.</Form.Text>
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group>
								<Form.Label>Códigos postales</Form.Label>
								<Form.Control
									value={postalCodes}
									onChange={(event) => setPostalCodes(event.target.value)}
									placeholder="5000, 5006"
								/>
								<Form.Text>Separados por comas.</Form.Text>
							</Form.Group>
						</Col>
						<Col xs={12}>
							<Form.Label>Días de entrega</Form.Label>
							<div className="distribution-days">
								{DAYS.map((day, index) => (
									<Form.Check
										key={day}
										inline
										type="checkbox"
										id={`zone-day-${index}`}
										label={day}
										checked={deliveryDays.includes(index)}
										onChange={() => toggleDay(index)}
									/>
								))}
							</div>
						</Col>
					</Row>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={pending}>Cancelar</Button>
					<Button type="submit" disabled={pending}>{pending ? "Guardando..." : "Guardar zona"}</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
