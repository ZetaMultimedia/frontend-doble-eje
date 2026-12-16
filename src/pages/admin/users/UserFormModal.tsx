import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Alert, Button, Form, Modal, Spinner } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/errors";
import { useCreateUser, useUpdateUser } from "@/api/hooks/useUsers";
import type { AdminUserInput, AuthUser, UserRole } from "@/api/types";

const userSchema = z.object({
	name: z.string().trim().min(1, "Ingresá el nombre").max(80, "Usá hasta 80 caracteres"),
	lastname: z.string().trim().min(1, "Ingresá el apellido").max(80, "Usá hasta 80 caracteres"),
	email: z.string().trim().email("Ingresá un email válido").max(254, "El email es demasiado largo"),
	role: z.enum(["MASTER_ADMIN", "ADMIN", "CLIENT"]),
});

type UserFormValues = z.infer<typeof userSchema>;
type FormField = keyof UserFormValues;
const FORM_FIELDS: FormField[] = ["name", "lastname", "email", "role"];
const FORM_FIELD_SET = new Set<string>(FORM_FIELDS);
const ROLE_LABELS: Record<UserRole, string> = {
	MASTER_ADMIN: "Master Admin",
	ADMIN: "Admin",
	CLIENT: "Cliente",
};

interface UserFormModalProps {
	user?: AuthUser;
	onClose: () => void;
	onSaved: (message: string) => void;
}

function isFormField(field: string): field is FormField {
	return FORM_FIELD_SET.has(field);
}

export function UserFormModal({ user, onClose, onSaved }: UserFormModalProps) {
	const createUser = useCreateUser();
	const updateUser = useUpdateUser();
	const [formError, setFormError] = useState<string | null>(null);
	const {
		register: field,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting, dirtyFields },
	} = useForm<UserFormValues>({
		resolver: zodResolver(userSchema),
		mode: "onTouched",
		defaultValues: {
			name: user?.name ?? "",
			lastname: user?.lastname ?? "",
			email: user?.email ?? "",
			role: user?.role ?? "CLIENT",
		},
	});

	const onSubmit = handleSubmit(async (values) => {
		setFormError(null);
		try {
			if (user) {
				const changes: Partial<AdminUserInput> = {};
				for (const name of FORM_FIELDS) {
					if (dirtyFields[name] && !(user.role === "MASTER_ADMIN" && name === "role")) {
						Object.assign(changes, { [name]: values[name] });
					}
				}
				if (Object.keys(changes).length === 0) {
					onClose();
					return;
				}
				await updateUser.mutateAsync({ id: user.id, changes });
				onSaved(`Actualizaste a ${values.name} ${values.lastname}.`);
			} else {
				await createUser.mutateAsync(values);
				onSaved(`Creaste a ${values.name} ${values.lastname}.`);
			}
		} catch (error) {
			if (!(error instanceof ApiError) || error.isNetworkError) {
				setFormError("No pudimos conectar con el servidor. Probá de nuevo en un momento.");
				return;
			}
			let shown = false;
			for (const [name, message] of Object.entries(error.fieldErrors)) {
				if (isFormField(name)) {
					setError(name, { message });
					shown = true;
				}
			}
			if (!shown) setFormError(error.message);
		}
	});

	return (
		<Modal
			show
			centered
			onHide={isSubmitting ? undefined : onClose}
			backdrop="static"
			aria-labelledby="user-form-title"
		>
			<Form noValidate onSubmit={onSubmit}>
				<Modal.Header closeButton={!isSubmitting}>
					<Modal.Title id="user-form-title" as="h2" className="h5">
						{user ? "Editar usuario" : "Nuevo usuario"}
					</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{formError && <Alert variant="danger" role="alert">{formError}</Alert>}
					<div className="row g-3">
						<Form.Group className="col-sm-6" controlId="user-name">
							<Form.Label>Nombre</Form.Label>
							<Form.Control maxLength={80} isInvalid={Boolean(errors.name)} {...field("name")} />
							<Form.Control.Feedback type="invalid">{errors.name?.message}</Form.Control.Feedback>
						</Form.Group>
						<Form.Group className="col-sm-6" controlId="user-lastname">
							<Form.Label>Apellido</Form.Label>
							<Form.Control maxLength={80} isInvalid={Boolean(errors.lastname)} {...field("lastname")} />
							<Form.Control.Feedback type="invalid">{errors.lastname?.message}</Form.Control.Feedback>
						</Form.Group>
					</div>
					<Form.Group controlId="user-email" className="mt-3">
						<Form.Label>Email</Form.Label>
						<Form.Control
							type="email"
							autoComplete="email"
							maxLength={254}
							isInvalid={Boolean(errors.email)}
							{...field("email")}
						/>
						<Form.Control.Feedback type="invalid">{errors.email?.message}</Form.Control.Feedback>
					</Form.Group>
					<Form.Group controlId="user-role" className="mt-3">
						<Form.Label>Rol</Form.Label>
						{user?.role === "MASTER_ADMIN" ? (
							<>
								<input type="hidden" {...field("role")} />
								<Form.Control plaintext readOnly value={ROLE_LABELS.MASTER_ADMIN} />
								<Form.Text>El rol Master Admin está protegido y no se puede cambiar aquí.</Form.Text>
							</>
						) : (
							<>
								<Form.Select isInvalid={Boolean(errors.role)} {...field("role")}>
									{Object.entries(ROLE_LABELS).map(([role, label]) => (
										<option key={role} value={role}>{label}</option>
									))}
								</Form.Select>
								<Form.Control.Feedback type="invalid">{errors.role?.message}</Form.Control.Feedback>
							</>
						)}
					</Form.Group>
					<p className="small text-body-secondary mt-3 mb-0">
						No se solicita ni se muestra información de contraseñas.
					</p>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={isSubmitting}>
						Cancelar
					</Button>
					<Button type="submit" variant="primary" disabled={isSubmitting}>
						{isSubmitting && <Spinner size="sm" className="me-2" aria-hidden="true" />}
						{user ? "Guardar cambios" : "Crear usuario"}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
