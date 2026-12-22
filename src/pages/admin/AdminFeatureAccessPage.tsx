import { useState } from "react";
import { Alert, Badge, Button, Container, Form, Spinner, Table } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useFeatureAccess, useUpdateFeatureAccess } from "@/api/hooks/useFeatureAccess";
import type { FeatureAccess, FeatureAvailability, UserRole } from "@/api/types";

const ROLES: UserRole[] = ["MASTER_ADMIN", "ADMIN", "CLIENT", "DRIVER", "CONTRACTOR"];
const ROLE_LABEL: Record<UserRole, string> = {
	MASTER_ADMIN: "Master Admin",
	ADMIN: "Admin",
	CLIENT: "Cliente",
	DRIVER: "Chofer",
	CONTRACTOR: "Contratista",
};
const AVAILABILITY_LABEL: Record<FeatureAvailability, string> = {
	ACTIVE: "Activa",
	UNDER_CONSTRUCTION: "En construcción",
	DISABLED: "Deshabilitada",
};
const FEATURE_LABEL: Record<string, string> = {
	FEATURE_ROLE_PERMISSIONS: "Gestión de accesos y funciones",
	KIT_COMPATIBILITY_UI: "Compatibilidad de kits",
	WHATSAPP_NOTIFICATIONS: "Notificaciones por WhatsApp",
	EMAIL_NOTIFICATIONS: "Notificaciones por email",
	DIRECT_PURCHASE: "Compra directa",
	WEB_PUSH: "Notificaciones web push",
	DELIVERY_PANEL: "Panel de entregas",
	NOTIFICATION_PREFERENCES: "Preferencias de notificaciones",
};
const FEATURE_ACTIONS: Record<string, string[]> = {
	FEATURE_ROLE_PERMISSIONS: ["read", "manage"],
	KIT_COMPATIBILITY_UI: ["read", "manage"],
	WHATSAPP_NOTIFICATIONS: ["read", "manage", "send"],
	EMAIL_NOTIFICATIONS: ["read", "manage", "send"],
	DIRECT_PURCHASE: ["read", "buy", "manage"],
	WEB_PUSH: ["read", "manage", "send"],
	DELIVERY_PANEL: ["read_assigned", "update_delivery_status", "manage"],
	NOTIFICATION_PREFERENCES: ["read_own", "update_own"],
};

function rolePermissions(feature: FeatureAccess) {
	return ROLES.map((role) => ({ role, actions: feature.permissions[role] ?? [] }));
}

export function AdminFeatureAccessPage() {
	const features = useFeatureAccess();
	const update = useUpdateFeatureAccess();
	const [drafts, setDrafts] = useState<Record<string, FeatureAccess>>({});
	const [notice, setNotice] = useState<string | null>(null);

	const rows = features.data?.map((feature) => drafts[feature.featureKey] ?? feature) ?? Object.values(drafts);
	const errorMessage = update.error instanceof ApiError ? update.error.message : "No pudimos guardar la configuración.";

	const changeAvailability = (feature: FeatureAccess, availability: FeatureAvailability) => {
		setDrafts((current) => ({ ...current, [feature.featureKey]: { ...feature, availability } }));
	};

	const toggleAction = (feature: FeatureAccess, role: UserRole, action: string) => {
		const permissions = Object.fromEntries(rolePermissions(feature).map((permission) => {
			if (permission.role !== role) return permission;
			const actions = permission.actions.includes(action)
				? permission.actions.filter((item) => item !== action)
				: [...permission.actions, action];
			return { ...permission, actions };
		}).map((permission) => [permission.role, permission.actions]));
		setDrafts((current) => ({ ...current, [feature.featureKey]: { ...feature, permissions } }));
	};

	const save = (feature: FeatureAccess) => {
		update.mutate(
			{ featureKey: feature.featureKey, availability: feature.availability, permissions: feature.permissions },
			{ onSuccess: () => setNotice(`${FEATURE_LABEL[feature.featureKey] ?? feature.featureKey} actualizado.`) },
		);
	};

	return (
		<Container className="py-4">
			<div className="mb-4">
				<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
					Configuración / Accesos
				</p>
				<h1 className="h2 mb-2">Disponibilidad y permisos</h1>
				<p className="text-body-secondary mb-0">
					Definí qué funciones están disponibles y qué acciones puede realizar cada rol.
				</p>
			</div>

			{notice && <Alert variant="success" dismissible onClose={() => setNotice(null)}>{notice}</Alert>}
			{update.isError && <Alert variant="danger">{errorMessage}</Alert>}
			{features.isPending && <div className="text-center py-5"><Spinner animation="border" role="status" /></div>}
			{features.isError && <Alert variant="danger">No pudimos cargar la configuración de funciones.</Alert>}

			{!features.isPending && !features.isError && (
				<div className="d-grid gap-4">
					{rows.map((feature) => (
						<section className="card shadow-sm" key={feature.featureKey}>
							<div className="card-body">
								<div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
									<div>
										<h2 className="h5 mb-1">{FEATURE_LABEL[feature.featureKey] ?? feature.featureKey}</h2>
										<code className="small text-body-secondary">{feature.featureKey}</code>
									</div>
									<div className="d-flex align-items-center gap-2">
										<Badge bg={feature.availability === "ACTIVE" ? "success" : feature.availability === "UNDER_CONSTRUCTION" ? "warning" : "secondary"}>
											{AVAILABILITY_LABEL[feature.availability]}
										</Badge>
										<Form.Select
											size="sm"
											aria-label={`Disponibilidad de ${feature.featureKey}`}
											value={feature.availability}
											onChange={(event) => changeAvailability(feature, event.target.value as FeatureAvailability)}
										>
											{Object.entries(AVAILABILITY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
										</Form.Select>
										<Button size="sm" onClick={() => save(feature)} disabled={update.isPending}>Guardar</Button>
									</div>
								</div>
								<div className="table-responsive">
									<Table bordered hover size="sm" className="mb-0 align-middle">
										<thead><tr><th>Rol</th><th>Acciones permitidas</th></tr></thead>
										<tbody>
											{rolePermissions(feature).map((permission) => (
												<tr key={permission.role}>
													<th scope="row">{ROLE_LABEL[permission.role]}</th>
													<td>
														<div className="d-flex flex-wrap gap-3">
															{(FEATURE_ACTIONS[feature.featureKey] ?? []).map((action) => (
																<Form.Check
																	key={action}
																	type="checkbox"
																	label={action}
																	checked={permission.actions.includes(action)}
																	onChange={() => toggleAction(feature, permission.role, action)}
																	disabled={feature.featureKey === "FEATURE_ROLE_PERMISSIONS" && permission.role === "MASTER_ADMIN" && action === "manage"}
																/>
															))}
														</div>
													</td>
												</tr>
											))}
										</tbody>
									</Table>
								</div>
							</div>
						</section>
					))}
				</div>
			)}
		</Container>
	);
}
