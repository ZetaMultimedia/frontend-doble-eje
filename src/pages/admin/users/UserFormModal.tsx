import { useState } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/api/errors";
import { useCreateUser, useUpdateUser } from "@/api/hooks/useUsers";
import type { AdminUser, CreateUserInput, UpdateUserInput, UserRole } from "@/api/types";

const createSchema = z.object({
	name: z.string().trim().min(1, "Ingresá el nombre"),
	lastname: z.string().trim().min(1, "Ingresá el apellido"),
	email: z.string().trim().email("Ingresá un email válido"),
	password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
	role: z.enum(["MASTER_ADMIN", "ADMIN", "CLIENT"]),
	active: z.boolean(),
});

type CreateValues = z.infer<typeof createSchema>;

interface Props {
	user?: AdminUser | null;
	onClose: () => void;
	onSaved: (message: string) => void;
}

// Backend field names in validation errors -> form fields.
const SERVER_FIELD: Record<string, string> = { firstName: "name", lastName: "lastname", isActive: "active" };

export function UserFormModal({ user, onClose, onSaved }: Props) {
	const create = useCreateUser();
	const update = useUpdateUser();
	const pending = create.isPending || update.isPending;
	const [serverError, setServerError] = useState<string | null>(null);
	const isProtectedMaster = user?.role === "MASTER_ADMIN";

	const form = useForm<CreateValues>({
		resolver: zodResolver(createSchema),
		defaultValues: user
			? { name: user.name, lastname: user.lastname, email: user.email, password: "unchanged", role: user.role, active: user.active }
			: { name: "", lastname: "", email: "", password: "", role: "CLIENT", active: true },
	});

	const submit = (values: CreateValues) => {
		setServerError(null);
		const handlers = {
			onSuccess: () => onSaved(user ? "Usuario actualizado." : "Usuario creado."),
			onError: (error: unknown) => {
				if (error instanceof ApiError) {
					setServerError(error.status === 409 ? "Ya existe un usuario con ese email." : error.message);
					for (const [field, message] of Object.entries(error.fieldErrors)) {
						form.setError((SERVER_FIELD[field] ?? field) as keyof CreateValues, { message });
					}
				} else {
					setServerError("No se pudo guardar el usuario.");
				}
			},
		};

		if (user) {
			const id = user._id ?? user.id;
			// The Master Admin keeps its role and stays active: the backend
			// doesn't accept either field for it.
			const changes: UpdateUserInput = {
				name: values.name,
				lastname: values.lastname,
				email: values.email,
				...(!isProtectedMaster && { role: values.role as UserRole, active: values.active }),
			};
			update.mutate({ id, changes }, handlers);
		} else {
			const input = values as CreateValues;
			create.mutate(
				{
					name: input.name,
					lastname: input.lastname,
					email: input.email,
					password: input.password,
					role: input.role,
					active: input.active,
				} satisfies CreateUserInput,
				handlers,
			);
		}
	};

	const error = (field: keyof CreateValues) => form.formState.errors[field]?.message;

	return (
		<Modal show onHide={pending ? undefined : onClose} centered>
			<Form onSubmit={form.handleSubmit(submit)}>
				<Modal.Header closeButton={!pending}>
					<Modal.Title as="h2" className="h5">{user ? "Editar usuario" : "Nuevo usuario"}</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{serverError && <Alert variant="danger" role="alert">{serverError}</Alert>}
					{isProtectedMaster && (
						<Alert variant="warning" className="small">
							Las cuentas Master Admin están protegidas: no se puede cambiar su rol ni desactivarla.
						</Alert>
					)}
					<Row className="g-3">
						<Col sm={6}>
							<Form.Group>
								<Form.Label>Nombre</Form.Label>
								<Form.Control {...form.register("name")} isInvalid={!!error("name")} />
								<Form.Control.Feedback type="invalid">{error("name")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col sm={6}>
							<Form.Group>
								<Form.Label>Apellido</Form.Label>
								<Form.Control {...form.register("lastname")} isInvalid={!!error("lastname")} />
								<Form.Control.Feedback type="invalid">{error("lastname")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col xs={12}>
							<Form.Group>
								<Form.Label>Email</Form.Label>
								<Form.Control type="email" {...form.register("email")} isInvalid={!!error("email")} />
								<Form.Control.Feedback type="invalid">{error("email")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						{!user && (
							<Col xs={12}>
								<Form.Group>
									<Form.Label>Contraseña</Form.Label>
									<Form.Control
										type="password"
										autoComplete="new-password"
										{...form.register("password")}
										isInvalid={!!error("password")}
									/>
									<Form.Control.Feedback type="invalid">{error("password")}</Form.Control.Feedback>
								</Form.Group>
							</Col>
						)}
						<Col sm={7}>
							<Form.Group>
								<Form.Label>Rol</Form.Label>
								<Form.Select {...form.register("role")} disabled={isProtectedMaster}>
									<option value="CLIENT">Cliente</option>
									<option value="ADMIN">Admin</option>
									<option value="MASTER_ADMIN">Master Admin</option>
								</Form.Select>
							</Form.Group>
						</Col>
						<Col sm={5} className="d-flex align-items-end pb-2">
							<Form.Check
								type="switch"
								label="Usuario activo"
								disabled={isProtectedMaster}
								{...form.register("active")}
							/>
						</Col>
					</Row>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={pending}>Cancelar</Button>
					<Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
