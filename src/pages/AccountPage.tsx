import { useEffect, useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { Link } from "react-router-dom";
import { authService } from "@/api/services/auth.service";
import { useMyOrders } from "@/api/hooks/useOrders";
import { useAuthStore } from "@/store/auth.store";
import { PATHS } from "@/router/paths";
import "leaflet/dist/leaflet.css";

const DEFAULT_POSITION: [number, number] = [-34.6037, -58.3816];

function LocationPicker({ onPick }: { onPick: (position: [number, number]) => void }) {
	useMapEvents({
		click: (event) => onPick([event.latlng.lat, event.latlng.lng]),
	});
	return null;
}

export function AccountPage() {
	const user = useAuthStore((state) => state.user);
	const setUser = useAuthStore((state) => state.setUser);
	const orders = useMyOrders();
	const [firstName, setFirstName] = useState(user?.name ?? "");
	const [lastName, setLastName] = useState(user?.lastname ?? "");
	const [email, setEmail] = useState(user?.email ?? "");
	const [username, setUsername] = useState(user?.username ?? "");
	const [password, setPassword] = useState("");
	const [address, setAddress] = useState("");
	const [reference, setReference] = useState("");
	const [position, setPosition] = useState<[number, number]>(DEFAULT_POSITION);
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [locationSaving, setLocationSaving] = useState(false);

	useEffect(() => {
		void authService.getDeliveryLocation().then(({ location }) => {
			if (!location) return;
			setAddress(location.address ?? "");
			setReference(location.reference ?? "");
			setPosition([location.location.coordinates[1], location.location.coordinates[0]]);
		}).catch(() => setError("No pudimos cargar tu ubicación guardada."));
	}, []);

	const saveProfile = async () => {
		setSaving(true);
		setError(null);
		try {
			const next = await authService.updateProfile({
				firstName: firstName.trim(),
				lastName: lastName.trim(),
				username: username.trim(),
				email: email.trim(),
				...(password ? { password } : {}),
			});
			setUser(next);
			setPassword("");
			setNotice("Datos de cuenta actualizados.");
		} catch (requestError) {
			setError(requestError instanceof Error ? requestError.message : "No pudimos actualizar tus datos.");
		} finally {
			setSaving(false);
		}
	};

	const saveLocation = async () => {
		setLocationSaving(true);
		setError(null);
		try {
			await authService.saveDeliveryLocation({
				address: address.trim() || undefined,
				reference: reference.trim() || undefined,
				longitude: position[1],
				latitude: position[0],
			});
			setNotice("Ubicación de entrega guardada.");
		} catch (requestError) {
			setError(requestError instanceof Error ? requestError.message : "No pudimos guardar tu ubicación.");
		} finally {
			setLocationSaving(false);
		}
	};

	const requestDeletion = async () => {
		if (!window.confirm("¿Querés solicitar la eliminación de tu cuenta? El equipo revisará la solicitud.")) return;
		try {
			const result = await authService.requestDeletion();
			setNotice(result.message);
		} catch (requestError) {
			setError(requestError instanceof Error ? requestError.message : "No pudimos enviar la solicitud.");
		}
	};

	return (
		<Container className="py-4 py-md-5">
			<header className="mb-4">
				<p className="small fw-bold text-uppercase text-danger mb-2">Mi cuenta</p>
				<h1 className="h2 mb-1">Panel de usuario</h1>
				<p className="text-body-secondary mb-0">Administrá tus datos, ubicación y pedidos.</p>
			</header>
			{notice && <Alert variant="success" dismissible onClose={() => setNotice(null)}>{notice}</Alert>}
			{error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}
			<Row className="g-4">
				<Col xs={12} lg={6}>
					<Card className="h-100">
						<Card.Body>
							<Card.Title>Información personal</Card.Title>
							<Form.Group className="mb-3">
								<Form.Label>Nombre</Form.Label>
								<Form.Control value={firstName} onChange={(event) => setFirstName(event.target.value)} />
							</Form.Group>
							<Form.Group className="mb-3">
								<Form.Label>Apellido</Form.Label>
								<Form.Control value={lastName} onChange={(event) => setLastName(event.target.value)} />
							</Form.Group>
							<Form.Group className="mb-3">
								<Form.Label>Nombre de usuario</Form.Label>
								<Form.Control value={username} onChange={(event) => setUsername(event.target.value)} />
							</Form.Group>
							<Form.Group className="mb-3">
								<Form.Label>Email</Form.Label>
								<Form.Control type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
							</Form.Group>
							<Form.Group className="mb-3">
								<Form.Label>Nueva contraseña</Form.Label>
								<Form.Control
									type="password"
									value={password}
									placeholder="Dejar vacío para conservarla"
									autoComplete="new-password"
									onChange={(event) => setPassword(event.target.value)}
								/>
							</Form.Group>
							<Button onClick={() => void saveProfile()} disabled={saving}>
								{saving ? "Guardando..." : "Guardar datos"}
							</Button>
						</Card.Body>
					</Card>
				</Col>
				<Col xs={12} lg={6}>
					<Card className="h-100">
						<Card.Body>
							<Card.Title>Ubicación de entrega</Card.Title>
							<Form.Group className="mb-3">
								<Form.Label>Dirección</Form.Label>
								<Form.Control value={address} onChange={(event) => setAddress(event.target.value)} />
							</Form.Group>
							<Form.Group className="mb-3">
								<Form.Label>Referencia</Form.Label>
								<Form.Control value={reference} onChange={(event) => setReference(event.target.value)} />
							</Form.Group>
							<MapContainer center={position} zoom={13} style={{ height: 260 }} className="rounded mb-2">
								<TileLayer
									attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
									url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
								/>
								<LocationPicker onPick={setPosition} />
								<CircleMarker center={position} radius={10} pathOptions={{ color: "#c8101c" }} />
							</MapContainer>
							<Form.Text>Hacé clic en el mapa para ubicar el punto exacto.</Form.Text>
							<div className="small text-body-secondary mt-2 mb-3">
								Latitud {position[0].toFixed(6)} · Longitud {position[1].toFixed(6)}
							</div>
							<Button onClick={() => void saveLocation()} disabled={locationSaving}>
								{locationSaving ? "Guardando..." : "Guardar ubicación"}
							</Button>
						</Card.Body>
					</Card>
				</Col>
				<Col xs={12}>
					<Card>
						<Card.Body className="d-flex flex-wrap align-items-center gap-3">
							<div className="me-auto">
								<Card.Title className="mb-1">Historial de envíos</Card.Title>
								<Card.Text className="mb-0 text-body-secondary">
									{orders.isPending ? "Cargando pedidos..." : `${orders.data?.length ?? 0} pedido(s) registrados.`}
								</Card.Text>
							</div>
							<Link className="btn btn-outline-primary" to={PATHS.purchases}>Ver historial completo</Link>
						</Card.Body>
					</Card>
				</Col>
				<Col xs={12}>
					<Card border="danger">
						<Card.Body className="d-flex flex-wrap align-items-center gap-3">
							<div className="me-auto">
								<Card.Title className="h5">Solicitar eliminación de cuenta</Card.Title>
								<Card.Text className="mb-0 text-body-secondary">
									La solicitud será revisada por el equipo antes de desactivar tu cuenta.
								</Card.Text>
							</div>
							<Button variant="outline-danger" onClick={() => void requestDeletion()}>Solicitar eliminación</Button>
						</Card.Body>
					</Card>
				</Col>
			</Row>
			{orders.isError && <Alert variant="warning" className="mt-3">No pudimos cargar el historial de pedidos.</Alert>}
			{orders.isPending && <Spinner className="visually-hidden" />}
		</Container>
	);
}
