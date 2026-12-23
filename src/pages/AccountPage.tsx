import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Nav, Row, Spinner } from "react-bootstrap";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useLocation } from "react-router-dom";
import { authService } from "@/api/services/auth.service";
import { useMyOrders } from "@/api/hooks/useOrders";
import { useAuthStore } from "@/store/auth.store";
import "leaflet/dist/leaflet.css";
import { PurchaseDetail } from "./purchases/PurchaseDetail";
import { PurchaseList } from "./purchases/PurchaseList";

const DEFAULT_POSITION: [number, number] = [-34.6037, -58.3816];

function LocationPicker({ onPick }: { onPick: (position: [number, number]) => void }) {
	useMapEvents({
		click: (event) => onPick([event.latlng.lat, event.latlng.lng]),
	});
	return null;
}

function MapPosition({ position }: { position: [number, number] }) {
	const map = useMap();
	useEffect(() => {
		map.setView(position);
	}, [map, position]);
	return null;
}

export function AccountPage() {
	const user = useAuthStore((state) => state.user);
	const location = useLocation();
	const setUser = useAuthStore((state) => state.setUser);
	const orders = useMyOrders();
	const [firstName, setFirstName] = useState(user?.name ?? "");
	const [lastName, setLastName] = useState(user?.lastname ?? "");
	const [email, setEmail] = useState(user?.email ?? "");
	const [username, setUsername] = useState(user?.username ?? "");
	const [password, setPassword] = useState("");
	const [address, setAddress] = useState("");
	const [postalCode, setPostalCode] = useState("");
	const [city, setCity] = useState("");
	const [province, setProvince] = useState("");
	const [availableForShipping, setAvailableForShipping] = useState(true);
	const [reference, setReference] = useState("");
	const [position, setPosition] = useState<[number, number]>(DEFAULT_POSITION);
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [locationSaving, setLocationSaving] = useState(false);
	const [locatingPostalCode, setLocatingPostalCode] = useState(false);
	const [activeTab, setActiveTab] = useState<"account" | "orders">("account");
	const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
	const forcePasswordChange = Boolean((location.state as { forcePasswordChange?: boolean } | null)?.forcePasswordChange);

	useEffect(() => {
		void authService.getDeliveryLocation().then(({ location }) => {
			if (!location) return;
			setAddress(location.address ?? "");
			setPostalCode(location.postalCode ?? "");
			setCity(location.city ?? "");
			setProvince(location.province ?? "");
			setAvailableForShipping(location.availableForShipping ?? true);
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
				...(email.trim().toLowerCase() !== user?.email.trim().toLowerCase() ? { email: email.trim() } : {}),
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
				postalCode: postalCode.trim() || undefined,
				city: city.trim() || undefined,
				province: province.trim() || undefined,
				availableForShipping,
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

	const locatePostalCode = async () => {
		const addressQuery = address.trim();
		const code = postalCode.trim();
		if (!addressQuery && !code) return;
		setLocatingPostalCode(true);
		setError(null);
		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ar&street=${encodeURIComponent(addressQuery)}&city=${encodeURIComponent(city.trim())}&state=${encodeURIComponent(province.trim())}&postalcode=${encodeURIComponent(code)}`,
				{ headers: { Accept: "application/json" } },
			);
			if (!response.ok) throw new Error("No pudimos buscar el código postal.");
			const results = (await response.json()) as Array<{ lat: string; lon: string }>;
			if (!results[0]) throw new Error("No encontramos esa dirección. Podés ubicar el punto manualmente.");
			setPosition([Number(results[0].lat), Number(results[0].lon)]);
			setNotice("Mapa actualizado para la dirección y el código postal. Ajustá el marcador si hace falta.");
		} catch (requestError) {
			setError(requestError instanceof Error ? requestError.message : "No pudimos ubicar el código postal.");
		} finally {
			setLocatingPostalCode(false);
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
			{forcePasswordChange && (
				<Alert variant="warning">
					Un administrador solicitó un cambio de contraseña. Creá una nueva contraseña para continuar.
				</Alert>
			)}
			<Nav variant="tabs" activeKey={activeTab} onSelect={(key) => setActiveTab(key as "account" | "orders")} className="mb-4">
				<Nav.Item><Nav.Link eventKey="account">Datos y ubicación</Nav.Link></Nav.Item>
				<Nav.Item><Nav.Link eventKey="orders">Historial de pedidos <Badge bg="secondary">{orders.data?.length ?? 0}</Badge></Nav.Link></Nav.Item>
			</Nav>
			{activeTab === "orders" ? (
				<>
					{orders.isPending && <Spinner />}
					{orders.isError && <Alert variant="danger">No pudimos cargar el historial de pedidos.</Alert>}
					{!orders.isPending && !orders.isError && orders.data?.length === 0 && (
						<Alert variant="light">Todavía no tenés pedidos registrados.</Alert>
					)}
					{orders.data && orders.data.length > 0 && (
						<>
							<div className="d-flex justify-content-end mb-3">
								<Button variant="outline-secondary" size="sm" onClick={() => void orders.refetch()} disabled={orders.isFetching}>
									{orders.isFetching ? "Actualizando…" : "Actualizar historial"}
								</Button>
							</div>
							<PurchaseList
								orders={orders.data}
								selectedOrderId={selectedOrderId}
								onViewDetail={(orderId) => setSelectedOrderId((current) => current === orderId ? null : orderId)}
							/>
							{selectedOrderId && <div className="mt-4"><PurchaseDetail orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} /></div>}
						</>
					)}
				</>
			) : <Row className="g-4">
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
							<fieldset className="border rounded p-3 mb-3">
								<legend className="float-none w-auto px-2 fs-6 mb-0">Ubicar dirección</legend>
								<Form.Group className="mb-3">
									<Form.Label>Dirección</Form.Label>
									<Form.Control value={address} onChange={(event) => setAddress(event.target.value)} />
								</Form.Group>
								<Form.Group className="mb-2">
									<Form.Label>Código postal</Form.Label>
									<Form.Control value={postalCode} onChange={(event) => setPostalCode(event.target.value)} />
								</Form.Group>
								<Row className="g-2 mb-2">
									<Col xs={12} sm={6}>
										<Form.Label>Ciudad</Form.Label>
										<Form.Control value={city} onChange={(event) => setCity(event.target.value)} />
									</Col>
									<Col xs={12} sm={6}>
										<Form.Label>Provincia</Form.Label>
										<Form.Control value={province} onChange={(event) => setProvince(event.target.value)} />
									</Col>
								</Row>
								<Button
									type="button"
									variant="outline-secondary"
									size="sm"
									onClick={() => void locatePostalCode()}
									disabled={locatingPostalCode || (!address.trim() && !postalCode.trim())}
								>
									{locatingPostalCode ? "Buscando..." : "Buscar dirección y código postal"}
								</Button>
								<Form.Text className="d-block mt-2">
									Usá dirección, ciudad, provincia y código postal para centrar el mapa; después podés ajustar el punto manualmente.
								</Form.Text>
							</fieldset>
							<Form.Group className="mb-3">
								<Form.Label>Referencia</Form.Label>
								<Form.Control value={reference} onChange={(event) => setReference(event.target.value)} />
							</Form.Group>
							<Form.Check
								className="mb-3"
								type="switch"
								id="available-for-shipping"
								label="Estoy disponible para recibir envíos"
								checked={availableForShipping}
								onChange={(event) => setAvailableForShipping(event.target.checked)}
							/>
							<MapContainer center={position} zoom={13} style={{ height: 260 }} className="rounded mb-2">
								<TileLayer
									attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
									url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
								/>
								<MapPosition position={position} />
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
			</Row>}
			{orders.isError && <Alert variant="warning" className="mt-3">No pudimos cargar el historial de pedidos.</Alert>}
			{orders.isPending && <Spinner className="visually-hidden" />}
		</Container>
	);
}
