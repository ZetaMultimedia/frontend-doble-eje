import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Alert, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ApiError } from "@/api/errors";
import { PATHS } from "@/router/paths";
import { useRedirectAfterLogin } from "@/router/redirect";
import { useAuthStore } from "@/store/auth.store";

// Same rules as the backend (POST /api/auth/login).
const loginSchema = z.object({
	email: z.string().trim().min(1, "Ingresá tu email").email("Ingresá un email válido"),
	password: z.string().min(1, "Ingresá tu contraseña"),
	rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type LoginField = keyof LoginFormValues;

const SERVER_FIELDS: LoginField[] = ["email", "password"];

// Messages for each backend answer. The backend returns the same 401 for a
// wrong password and an unknown email, so we never say which one failed.
function loginErrorMessage(error: unknown) {
	if (!(error instanceof ApiError) || error.isNetworkError) {
		return "No pudimos conectar con el servidor. Probá de nuevo en un momento.";
	}
	switch (error.status) {
		case 401:
			return "El email o la contraseña no son correctos.";
		case 403:
			return "Tu cuenta está desactivada. Escribinos desde Contacto si creés que es un error.";
		case 429:
			return "Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo.";
		case 400:
			return "Revisá los datos marcados.";
		default:
			return "Algo salió mal. Probá de nuevo en un momento.";
	}
}

export function LoginPage() {
	const login = useAuthStore((state) => state.login);
	const redirectAfterLogin = useRedirectAfterLogin();
	const location = useLocation();
	const navigate = useNavigate();
	const [formError, setFormError] = useState<string | null>(null);
	const [showPassword, setShowPassword] = useState(false);

	const {
		register: field,
		handleSubmit,
		setError,
		resetField,
		setFocus,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		// Validate on submit, then while typing. Validating on blur would show the
		// email error while clicking the button, move it down and lose the click.
		mode: "onSubmit",
		reValidateMode: "onChange",
		defaultValues: { email: "", password: "", rememberMe: false },
	});

	const onSubmit = handleSubmit(async ({ email, password, rememberMe }) => {
		setFormError(null);
		try {
			// The backend answers with the user, the same data as GET /auth/me.
			const user = await login({ email, password, rememberMe });
			if (user.mustChangePassword) {
				navigate(PATHS.account, { replace: true, state: { forcePasswordChange: true } });
			} else {
				redirectAfterLogin(user);
			}
		} catch (error) {
			setFormError(loginErrorMessage(error));
			if (error instanceof ApiError && error.status === 400) {
				for (const name of SERVER_FIELDS) {
					const message = error.fieldErrors[name];
					if (message) setError(name, { message });
				}
			}
			// After a wrong password, clear it and let the user type it again.
			if (error instanceof ApiError && error.status === 401) {
				resetField("password");
				setFocus("password");
			}
		}
	});

	return (
		<Container className="py-5">
			<Row className="justify-content-center">
				<Col xs={12} sm={10} md={7} lg={5} xl={4}>
					<Card className="border-0 shadow-sm">
						<Card.Body className="p-4 p-md-5">
							<h1 className="h3 mb-1">Iniciar sesión</h1>
							<p className="text-body-secondary mb-4">Entrá para comprar y seguir tus pedidos.</p>

							{formError && (
								<Alert variant="danger" role="alert">
									{formError}
								</Alert>
							)}

							<Form noValidate onSubmit={onSubmit}>
								<Form.Group controlId="login-email" className="mb-3">
									<Form.Label>Email</Form.Label>
									<Form.Control
										type="email"
										autoComplete="email"
										autoFocus
										isInvalid={Boolean(errors.email)}
										{...field("email")}
									/>
									<Form.Control.Feedback type="invalid">{errors.email?.message}</Form.Control.Feedback>
								</Form.Group>

								<Form.Group controlId="login-password">
									<Form.Label>Contraseña</Form.Label>
									<InputGroup hasValidation>
										<Form.Control
											type={showPassword ? "text" : "password"}
											autoComplete="current-password"
											isInvalid={Boolean(errors.password)}
											{...field("password")}
										/>
										<Button
											variant="outline-secondary"
											onClick={() => setShowPassword((shown) => !shown)}
											aria-pressed={showPassword}
											aria-controls="login-password"
										>
											{showPassword ? "Ocultar" : "Mostrar"}
										</Button>
										<Form.Control.Feedback type="invalid">
											{errors.password?.message}
										</Form.Control.Feedback>
									</InputGroup>
								</Form.Group>

								<Form.Check
									type="checkbox"
									id="login-remember-me"
									label="Recordarme en este dispositivo"
									className="mt-3"
									{...field("rememberMe")}
								/>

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
											Ingresando…
										</>
									) : (
										"Iniciar sesión"
									)}
								</Button>
							</Form>

							<p className="text-center mt-4 mb-0">
								¿No tenés cuenta?{" "}
								{/* state: after registering, go back to the page that asked for the login */}
								<Link to={PATHS.register} state={location.state}>
									Creá una
								</Link>
							</p>
						</Card.Body>
					</Card>
				</Col>
			</Row>
		</Container>
	);
}
