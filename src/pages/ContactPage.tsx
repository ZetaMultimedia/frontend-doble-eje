import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { useFieldArray, useForm } from "react-hook-form";
import { ApiError } from "@/api/errors";
import { inquiriesService } from "@/api/services/inquiries.service";
import { useIsAuthenticated } from "@/store/auth.store";
import { PageBanner } from "@/components/PageBanner";
import {
	contactFormDefaultValues,
	contactFormSchema,
	type ContactFormInput,
	type ContactFormValues,
} from "@/pages/contact/contactForm.schema";

function todayIsoDate() {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, "0");
	const day = String(today.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

const CONTACT_FIELD_NAMES = [
	"website",
	"name",
	"email",
	"phone",
	"type",
	"message",
] as const;
type ContactFieldName = (typeof CONTACT_FIELD_NAMES)[number];
const MAX_ATTACHMENT_FILES = 2;
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ATTACHMENT_TYPES = new Set([
	"application/pdf",
	"application/msword",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"image/jpeg",
	"image/png",
	"image/webp",
]);

function isContactField(field: string): field is ContactFieldName {
	return (CONTACT_FIELD_NAMES as readonly string[]).includes(field);
}

export function ContactPage() {
	const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
	const [submittedInquiry, setSubmittedInquiry] = useState<{ id: string; files: File[] } | null>(null);
	const isAuthenticated = useIsAuthenticated();

	const {
		register,
		handleSubmit,
		watch,
		control,
		reset,
		setError,
		setValue,
		formState: { errors },
	} = useForm<ContactFormInput, unknown, ContactFormValues>({
		resolver: zodResolver(contactFormSchema),
		mode: "onTouched",
		defaultValues: contactFormDefaultValues,
	});

	const selectedType = watch("type");
	const isVisit = selectedType === "VISIT";
	const { fields, append, remove } = useFieldArray({ control, name: "availabilityWindows" });

	useEffect(() => {
		if (isVisit && fields.length === 0) append({ date: "", timeFrom: "", timeTo: "" });
	}, [append, fields.length, isVisit]);

	const handleFilesChange = (files: FileList | null) => {
		const nextFiles = Array.from(files ?? []);
		if (nextFiles.length > MAX_ATTACHMENT_FILES) {
			setSelectedFiles([]);
			setSubmitError("Podés adjuntar hasta 2 archivos.");
			return;
		}
		if (nextFiles.some((file) => file.size > MAX_ATTACHMENT_BYTES || !ATTACHMENT_TYPES.has(file.type))) {
			setSelectedFiles([]);
			setSubmitError("Cada archivo debe ser PDF, DOC, DOCX, JPG, PNG o WEBP de hasta 5 MB.");
			return;
		}
		setSubmitError(null);
		setSelectedFiles(nextFiles);
	};

	const downloadAttachment = async (index: number, name: string) => {
		if (!submittedInquiry) return;
		try {
			const blob = await inquiriesService.downloadAttachment(submittedInquiry.id, index);
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement("a");
			anchor.href = url;
			anchor.download = name;
			anchor.click();
			URL.revokeObjectURL(url);
		} catch {
			setSubmitError("No pudimos descargar el archivo adjunto.");
		}
	};

	const onSubmit = handleSubmit(async (values) => {
		setSubmittedMessage(null);
		setSubmitError(null);
		setIsSubmitting(true);

		try {
			const response = await inquiriesService.create({
				name: values.name.trim(),
				email: values.email.trim(),
				phone: values.phone?.trim() || undefined,
				type: values.type,
				preferredDate: values.availabilityWindows[0]?.date || undefined,
				preferredTime: values.availabilityWindows[0]
					? `${values.availabilityWindows[0].timeFrom} a ${values.availabilityWindows[0].timeTo}`
					: undefined,
				availabilityWindows: isVisit ? values.availabilityWindows : [],
				message: values.message.trim(),
				attachments: isAuthenticated ? selectedFiles : undefined,
			});
			setSubmittedMessage(response.message);
			setSubmittedInquiry(selectedFiles.length > 0 ? { id: response.id, files: selectedFiles } : null);
			setSelectedFiles([]);
			reset(contactFormDefaultValues);
		} catch (error) {
			if (error instanceof ApiError) {
				let mappedVisibleFieldError = false;
				let hiddenFieldMessage: string | null = null;
				for (const [field, message] of Object.entries(error.fieldErrors)) {
					if (field === "website") {
						hiddenFieldMessage = message;
						continue;
					}
					if (isContactField(field)) {
						setError(field, { type: "server", message });
						mappedVisibleFieldError = true;
					}
				}
				if (hiddenFieldMessage) {
					setValue("website", "");
					setSubmitError("No pudimos enviar la consulta. Revisá los datos e intentá nuevamente.");
				} else if (error.status === 400 && !mappedVisibleFieldError) {
					setSubmitError(error.message);
				} else if (error.status !== 400) {
					setSubmitError(error.message);
				} else if (error.status === 400 && mappedVisibleFieldError) {
					setSubmitError("Revisá los campos marcados e intentá nuevamente.");
				}
			} else {
				setSubmitError("No pudimos enviar la consulta. Probá de nuevo.");
			}
		} finally {
			setIsSubmitting(false);
		}
	});

	return (
		<>
			<Container className="py-4 py-md-5">
				<PageBanner
					section="CONTACTO"
					title={<>Estamos para <span className="text-brand">ayudarte</span></>}
					description="Escribinos tu consulta o solicitá una visita. Te respondemos a la brevedad."
					index="04"
				/>
			</Container>

			<section className="py-5">
				<Container>
					<Row className="g-4">
						<Col xs={12} lg={8}>
							<Card className="border-0 shadow-sm">
								<Card.Body className="p-4 p-md-5">
									<h2 className="h3 mb-1">Envianos tu consulta</h2>
									<p className="text-body-secondary mb-4">
										Completá el formulario y nos pondremos en contacto con vos.
									</p>

									{submittedMessage && (
										<Alert
											variant="success"
											role="status"
											dismissible
											onClose={() => setSubmittedMessage(null)}
										>
											{submittedMessage}
										</Alert>
									)}
									{submittedInquiry && (
										<Alert variant="info">
											<div className="mb-2">Archivos adjuntos enviados:</div>
											<div className="d-flex flex-column gap-2">
												{submittedInquiry.files.map((file, index) => (
													<Button
														key={`${file.name}-${index}`}
														variant="link"
														className="p-0 text-start"
														onClick={() => void downloadAttachment(index, file.name)}
													>
														Descargar {file.name}
													</Button>
												))}
											</div>
										</Alert>
									)}
									{submitError && (
										<Alert
											variant="danger"
											role="alert"
											dismissible
											onClose={() => setSubmitError(null)}
										>
											{submitError}
										</Alert>
									)}

									<Form noValidate onSubmit={onSubmit}>
										<div className="visually-hidden" aria-hidden="true">
											<Form.Label htmlFor="contact-website">Sitio web</Form.Label>
											<Form.Control
												id="contact-website"
												type="text"
												tabIndex={-1}
												autoComplete="off"
												{...register("website")}
											/>
										</div>

										<Row className="g-3">
											<Col xs={12} md={6}>
												<Form.Group controlId="contact-name">
													<Form.Label>Nombre</Form.Label>
													<Form.Control
														type="text"
														autoComplete="name"
														placeholder="Tu nombre"
														isInvalid={Boolean(errors.name)}
														{...register("name")}
													/>
													<Form.Control.Feedback type="invalid">
														{errors.name?.message}
													</Form.Control.Feedback>
												</Form.Group>
											</Col>

											<Col xs={12} md={6}>
												<Form.Group controlId="contact-email">
													<Form.Label>Correo electrónico</Form.Label>
													<Form.Control
														type="email"
														autoComplete="email"
														placeholder="tu@correo.com"
														isInvalid={Boolean(errors.email)}
														{...register("email")}
													/>
													<Form.Control.Feedback type="invalid">
														{errors.email?.message}
													</Form.Control.Feedback>
												</Form.Group>
											</Col>

											<Col xs={12} md={6}>
												<Form.Group controlId="contact-phone">
													<Form.Label>
														Teléfono{" "}
														<span className="text-body-secondary fw-normal">
															{isVisit ? "(obligatorio)" : "(opcional)"}
														</span>
													</Form.Label>
													<Form.Control
														type="tel"
														autoComplete="tel"
														placeholder="Ej: +54 381 555-1234"
														isInvalid={Boolean(errors.phone)}
														{...register("phone")}
													/>
													<Form.Control.Feedback type="invalid">
														{errors.phone?.message}
													</Form.Control.Feedback>
												</Form.Group>
											</Col>

											<Col xs={12} md={6}>
												<Form.Group controlId="contact-type">
													<Form.Label>Tipo de consulta</Form.Label>
													<Form.Select
														isInvalid={Boolean(errors.type)}
														{...register("type")}
													>
														<option value="GENERAL">Consulta general</option>
														<option value="VISIT">Solicitud de visita</option>
													</Form.Select>
													<Form.Control.Feedback type="invalid">
														{errors.type?.message}
													</Form.Control.Feedback>
												</Form.Group>
											</Col>

											{isVisit && (
												<>
													<Col xs={12}>
														<Form.Label>
															Disponibilidad para la visita{" "}
															<span className="text-body-secondary fw-normal">(hasta 5 opciones)</span>
														</Form.Label>
														<div className="d-flex flex-column gap-2">
															{fields.map((field, index) => (
																<div key={field.id} className="border rounded p-2">
																	<div className="d-flex justify-content-between align-items-center mb-2">
																		<span className="small fw-semibold">Opción {index + 1}</span>
																		<Button type="button" size="sm" variant="outline-danger" onClick={() => remove(index)}>
																			Quitar
																		</Button>
																	</div>
																	<Row className="g-2">
																		<Col xs={12} md={4}>
																			<Form.Control
																				type="date"
																				min={todayIsoDate()}
																				aria-label={`Fecha de opción ${index + 1}`}
																				isInvalid={Boolean(errors.availabilityWindows?.[index]?.date)}
																				{...register(`availabilityWindows.${index}.date`)}
																			/>
																			<Form.Control.Feedback type="invalid">
																				{errors.availabilityWindows?.[index]?.date?.message}
																			</Form.Control.Feedback>
																		</Col>
																		<Col xs={6} md={3}>
																			<Form.Control
																				type="time"
																				aria-label={`Hora inicial de opción ${index + 1}`}
																				isInvalid={Boolean(errors.availabilityWindows?.[index]?.timeFrom)}
																				{...register(`availabilityWindows.${index}.timeFrom`)}
																			/>
																		</Col>
																		<Col xs={6} md={3}>
																			<Form.Control
																				type="time"
																				aria-label={`Hora final de opción ${index + 1}`}
																				isInvalid={Boolean(errors.availabilityWindows?.[index]?.timeTo)}
																				{...register(`availabilityWindows.${index}.timeTo`)}
																			/>
																		</Col>
																	</Row>
																	{(errors.availabilityWindows?.[index]?.timeFrom?.message ||
																		errors.availabilityWindows?.[index]?.timeTo?.message) && (
																		<div className="invalid-feedback d-block">
																			{errors.availabilityWindows[index]?.timeFrom?.message ||
																				errors.availabilityWindows[index]?.timeTo?.message}
																		</div>
																	)}
																</div>
															))}
														</div>
														{typeof errors.availabilityWindows?.message === "string" && (
															<div className="invalid-feedback d-block">{errors.availabilityWindows.message}</div>
														)}
														<Button
															type="button"
															variant="outline-secondary"
															className="mt-2"
															disabled={fields.length >= 5}
															onClick={() => append({ date: "", timeFrom: "", timeTo: "" })}
														>
															Agregar opción ({fields.length}/5)
														</Button>
													</Col>
												</>
											)}

											<Col xs={12}>
												<Form.Group controlId="contact-message">
													<Form.Label>Mensaje</Form.Label>
													<Form.Control
														as="textarea"
														rows={5}
														placeholder="Contanos en qué podemos ayudarte"
														isInvalid={Boolean(errors.message)}
														{...register("message")}
													/>
													<Form.Control.Feedback type="invalid">
														{errors.message?.message}
													</Form.Control.Feedback>
												</Form.Group>
											</Col>
											{isAuthenticated && (
												<Col xs={12}>
													<Form.Group controlId="contact-attachments">
														<Form.Label>Archivos adjuntos (opcional)</Form.Label>
														<Form.Control
															type="file"
															multiple
															accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
															onChange={(event) =>
																handleFilesChange((event.currentTarget as HTMLInputElement).files)
															}
														/>
														<Form.Text>
															Hasta 2 archivos, 5 MB cada uno. PDF, DOC, DOCX, JPG, PNG o WEBP.
														</Form.Text>
														{selectedFiles.length > 0 && (
															<div className="small text-body-secondary mt-2">
																{selectedFiles.map((file) => file.name).join(", ")}
															</div>
														)}
													</Form.Group>
												</Col>
											)}
										</Row>

										<Button type="submit" variant="primary" size="lg" className="w-100 mt-4" disabled={isSubmitting}>
											{isSubmitting ? (
												<>
													<Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
													Enviando...
												</>
											) : (
												"Enviar consulta"
											)}
										</Button>
									</Form>
								</Card.Body>
							</Card>
						</Col>

						<Col xs={12} lg={4}>
							<Card className="border-0 shadow-sm h-100">
								<Card.Body className="p-4 p-md-5">
									<p className="text-uppercase fw-semibold text-body-secondary mb-2">
										Atención personalizada
									</p>
									<h2 className="h4 mb-3">¿En qué podemos ayudarte?</h2>
									<p className="text-body-secondary mb-4">
										Si tenés una consulta sobre productos o necesitás coordinar una
										visita, completá el formulario y nuestro equipo se comunicará con
										vos.
									</p>

									<div className="border-start border-4 border-primary ps-3 mb-4">
										<h3 className="h6 mb-1">Consultas generales</h3>
										<p className="text-body-secondary mb-0 small">
											Te orientamos para encontrar la herramienta adecuada para tu
											proyecto.
										</p>
									</div>

									<div className="border-start border-4 border-primary ps-3">
										<h3 className="h6 mb-1">Solicitudes de visita</h3>
										<p className="text-body-secondary mb-0 small">
											Coordiná una fecha y horario preferido para recibir atención
											personalizada.
										</p>
									</div>
								</Card.Body>
							</Card>
						</Col>
					</Row>
				</Container>
			</section>
		</>
	);
}
