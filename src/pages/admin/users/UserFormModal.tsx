import { useEffect, useRef, useState } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";
import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/api/errors";
import { useCreateUser, useUpdateUser } from "@/api/hooks/useUsers";
import { useCurrentUser } from "@/store/auth.store";
import { adminDrafts } from "@/utils/adminDrafts";
import type { AdminUser, CreateUserInput, UpdateUserInput, UserRole } from "@/api/types";

const createSchema = z.object({
	name: z.string().trim().min(1, "Ingresá el nombre"),
	lastname: z.string().trim().min(1, "Ingresá el apellido"),
	email: z.string().trim().email("Ingresá un email válido"),
	password: z
		.string()
		.min(8, "La contraseña debe tener al menos 8 caracteres")
		.max(72, "La contraseña no puede superar los 72 caracteres"),
	role: z.enum(["MASTER_ADMIN", "ADMIN", "CLIENT", "DRIVER", "CONTRACTOR"]),
	active: z.boolean(),
});

type CreateValues = z.infer<typeof createSchema>;

interface Props {
	user?: AdminUser | null;
	onClose: () => void;
	onSaved: (message: string) => void;
}

export function UserFormModal({ user, onClose, onSaved }: Props) {
	const create = useCreateUser();
	const update = useUpdateUser();
	const currentUser = useCurrentUser();
	const pending = create.isPending || update.isPending;
	const [serverError, setServerError] = useState<string | null>(null);
	const draftInitialized = useRef<string | null>(null);
	const isProtectedMaster = user?.role === "MASTER_ADMIN";
	const adminId = currentUser?.id;
	const draftId = user?._id ?? user?.id ?? "new";
	const draftKey = adminId ? `${adminId}:${draftId}` : null;

	const form = useForm<CreateValues>({
		resolver: zodResolver(createSchema),
		defaultValues: user
			? { name: user.name, lastname: user.lastname, email: user.email, password: "unchanged", role: user.role, active: user.active }
			: { name: "", lastname: "", email: "", password: "", role: "CLIENT", active: true },
	});
	const values = useWatch({ control: form.control });

	useEffect(() => {
		if (!adminId) return;
		const stored = adminDrafts.user.read<CreateValues>(adminId, draftId);
		if (stored && createSchema.safeParse(stored.values).success) {
			form.reset(stored.values);
		} else if (stored) {
			adminDrafts.user.clear(adminId, draftId);
		}
		draftInitialized.current = draftKey;
	}, [adminId, draftId, draftKey, form]);

	useEffect(() => {
		if (!adminId || draftInitialized.current !== draftKey) return;
		const timer = window.setTimeout(() => adminDrafts.user.write(adminId, draftId, values), 700);
		return () => window.clearTimeout(timer);
	}, [adminId, draftId, draftKey, values]);

	const submit = (values: CreateValues) => {
		setServerError(null);
		const handlers = {
			onSuccess: () => {
				if (adminId) adminDrafts.user.clear(adminId, draftId);
				onSaved(user ? "Usuario actualizado." : "Usuario creado.");
			},
			onError: (error: unknown) => {
				if (error instanceof ApiError) {
					setServerError(error.status === 409 ? "Ya existe un usuario con ese email." : error.message);
					for (const [field, message] of Object.entries(error.fieldErrors)) {
						form.setError(field as keyof CreateValues, { message });
					}
				} else {
					setServerError("No se pudo guardar el usuario.");
				}
			},
		};

		if (user) {
			const id = user._id ?? user.id;
			const changes: UpdateUserInput = {
				name: values.name,
				lastname: values.lastname,
				email: values.email,
				role: isProtectedMaster ? "MASTER_ADMIN" : (values.role as UserRole),
				active: isProtectedMaster ? true : values.active,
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

	const handleClose = () => {
		if (adminId && draftInitialized.current === draftKey) adminDrafts.user.write(adminId, draftId, values);
		onClose();
	};

	const error = (field: keyof CreateValues) => form.formState.errors[field]?.message;

	return (
		<Modal show onHide={pending ? undefined : handleClose} centered>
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
									<option value="DRIVER">Chofer</option>
									<option value="CONTRACTOR">Contratista</option>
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
				<Button variant="outline-secondary" onClick={handleClose} disabled={pending}>Cancelar</Button>
					<Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
