import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "react-router-dom";
import { z } from "zod";
import { PATHS } from "@/router/paths";
import { useRedirectAfterLogin } from "@/router/redirect";
import { ApiError } from "@/api/errors";
import { useAuthStore } from "@/store/auth.store";

// Same rules as the backend (POST /api/auth/register): names up to 50
// characters, valid email, password between 8 and 72 characters.
const registerSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(1, "Ingresá tu nombre")
			.max(50, "El nombre no puede superar los 50 caracteres"),
		lastname: z
			.string()
			.trim()
			.min(1, "Ingresá tu apellido")
			.max(50, "El apellido no puede superar los 50 caracteres"),
		email: z.string().trim().min(1, "Ingresá tu email").email("Ingresá un email válido"),
		password: z
			.string()
			.min(8, "La contraseña debe tener al menos 8 caracteres")
			.max(72, "La contraseña no puede superar los 72 caracteres"),
		confirmPassword: z.string().min(1, "Repetí la contraseña"),
	})
	.refine((data) => data.password === data.confirmPassword, {
		path: ["confirmPassword"],
		message: "Las contraseñas no coinciden",
	});

type RegisterFormInput = z.input<typeof registerSchema>;
type RegisterFormValues = z.output<typeof registerSchema>;
type ServerField = "name" | "lastname" | "email" | "password";

const SERVER_FIELDS: ServerField[] = ["name", "lastname", "email", "password"];

export function RegisterPage() {
	const register = useAuthStore((state) => state.register);
	const redirectAfterLogin = useRedirectAfterLogin();
	const location = useLocation();
	const [formError, setFormError] = useState<string | null>(null);
	const [emailTaken, setEmailTaken] = useState(false);

	const {
		register: field,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<RegisterFormInput, unknown, RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		mode: "onTouched",
	});

	const onSubmit = handleSubmit(async ({ name, lastname, email, password }) => {
		setFormError(null);
		setEmailTaken(false);
		try {
			const user = await register({ name, lastname, email, password });
			redirectAfterLogin(user);
		} catch (error) {
			if (!(error instanceof ApiError) || error.isNetworkError) {
				setFormError("No pudimos conectar con el servidor. Probá de nuevo en un momento.");
				return;
			}
			if (error.status === 409) {
				setEmailTaken(true);
				setError("email", { message: "Ya existe una cuenta con este email" });
				return;
			}
			if (error.status === 400) {
				for (const name of SERVER_FIELDS) {
					const message = error.fieldErrors[name];
					if (message) setError(name, { message });
				}
				setFormError("Revisá los datos marcados.");
				return;
			}
			if (error.status === 429) {
				setFormError(error.message);
				return;
			}
			setFormError("Algo salió mal. Probá de nuevo en un momento.");
		}
	});

	return (
		<Container className="py-5">
			<Row className="justify-content-center">
				<Col xs={12} sm={10} md={8} lg={6} xl={5}>
					<Card className="border-0 shadow-sm">
						<Card.Body className="p-4 p-md-5">
							<h1 className="h3 mb-1">Crear cuenta</h1>
							<p className="text-body-secondary mb-4">
								Registrate para comprar y seguir tus pedidos.
							</p>

							{formError && (
								<Alert variant="danger" role="alert">
									{formError}
								</Alert>
							)}
							{emailTaken && (
								<Alert variant="warning">
									¿Ya tenés cuenta?{" "}
									<Link to={PATHS.login} state={location.state} className="alert-link">
										Iniciá sesión
									</Link>
									.
								</Alert>
							)}

							<Form noValidate onSubmit={onSubmit}>
								<Row className="g-3">
									<Col xs={12} sm={6}>
										<Form.Group controlId="register-name">
											<Form.Label>Nombre</Form.Label>
											<Form.Control
												autoComplete="given-name"
												isInvalid={Boolean(errors.name)}
												{...field("name")}
											/>
											<Form.Control.Feedback type="invalid">
												{errors.name?.message}
											</Form.Control.Feedback>
										</Form.Group>
									</Col>
									<Col xs={12} sm={6}>
										<Form.Group controlId="register-lastname">
											<Form.Label>Apellido</Form.Label>
											<Form.Control
												autoComplete="family-name"
												isInvalid={Boolean(errors.lastname)}
												{...field("lastname")}
											/>
											<Form.Control.Feedback type="invalid">
												{errors.lastname?.message}
											</Form.Control.Feedback>
										</Form.Group>
									</Col>
									<Col xs={12}>
										<Form.Group controlId="register-email">
											<Form.Label>Email</Form.Label>
											<Form.Control
												type="email"
												autoComplete="email"
												isInvalid={Boolean(errors.email)}
												{...field("email")}
											/>
											<Form.Control.Feedback type="invalid">
												{errors.email?.message}
											</Form.Control.Feedback>
										</Form.Group>
									</Col>
									<Col xs={12}>
										<Form.Group controlId="register-password">
											<Form.Label>Contraseña</Form.Label>
											<Form.Control
												type="password"
												autoComplete="new-password"
												aria-describedby="register-password-help"
												isInvalid={Boolean(errors.password)}
												{...field("password")}
											/>
											<Form.Text id="register-password-help" className="text-body-secondary">
												Entre 8 y 72 caracteres.
											</Form.Text>
											<Form.Control.Feedback type="invalid">
												{errors.password?.message}
											</Form.Control.Feedback>
										</Form.Group>
									</Col>
									<Col xs={12}>
										<Form.Group controlId="register-confirm-password">
											<Form.Label>Repetir contraseña</Form.Label>
											<Form.Control
												type="password"
												autoComplete="new-password"
												isInvalid={Boolean(errors.confirmPassword)}
												{...field("confirmPassword")}
											/>
											<Form.Control.Feedback type="invalid">
												{errors.confirmPassword?.message}
											</Form.Control.Feedback>
										</Form.Group>
									</Col>
								</Row>

								<Button
									type="submit"
									variant="primary"
									size="lg"
									className="w-100 mt-4"
									disabled={isSubmitting}
								>
									{isSubmitting ? (
										<>
											<Spinner as="span" animation="border" size="sm" className="me-2" aria-hidden="true" />
											Creando cuenta…
										</>
									) : (
										"Crear cuenta"
									)}
								</Button>
							</Form>

							<p className="text-center mt-4 mb-0">
								¿Ya tenés cuenta?{" "}
								<Link to={PATHS.login} state={location.state}>
									Iniciá sesión
								</Link>
							</p>
						</Card.Body>
					</Card>
				</Col>
			</Row>
		</Container>
	);
}
