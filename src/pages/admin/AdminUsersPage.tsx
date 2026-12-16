import { useRef, useState } from "react";
import { Alert, Badge, Button, Container, Pagination, Spinner, Table, Toast, ToastContainer } from "react-bootstrap";
import { Link } from "react-router-dom";
import { ApiError } from "@/api/errors";
import { useDeactivateUser, useUpdateUser, useUsers } from "@/api/hooks/useUsers";
import type { AuthUser, UserRole } from "@/api/types";
import { PATHS } from "@/router/paths";
import { useCurrentUser } from "@/store/auth.store";
import { ConfirmModal } from "./catalog/ConfirmModal";
import { UserFormModal } from "./users/UserFormModal";

const PAGE_SIZE = 10;
const ROLE_LABELS: Record<UserRole, string> = {
	MASTER_ADMIN: "Master Admin",
	ADMIN: "Admin",
	CLIENT: "Cliente",
};
type FormState = { mode: "create" } | { mode: "edit"; user: AuthUser } | null;

function errorMessage(error: unknown) {
	if (error instanceof ApiError && error.status === 403) {
		return "No tenés permisos para gestionar usuarios.";
	}
	return error instanceof ApiError ? error.message : "Algo salió mal. Probá de nuevo.";
}

function userName(user: AuthUser) {
	return `${user.name} ${user.lastname}`.trim();
}

function initials(user: AuthUser) {
	return `${user.name.charAt(0)}${user.lastname.charAt(0)}`.toUpperCase();
}

export function AdminUsersPage() {
	const currentUser = useCurrentUser();
	const [page, setPage] = useState(1);
	const [form, setForm] = useState<FormState>(null);
	const [toDeactivate, setToDeactivate] = useState<AuthUser | null>(null);
	const [notice, setNotice] = useState<{ id: number; message: string; variant: "success" | "danger" } | null>(null);
	const noticeId = useRef(0);
	const users = useUsers({ page, limit: PAGE_SIZE });
	const deactivateUser = useDeactivateUser();
	const updateUser = useUpdateUser();
	const data = users.data;

	const showNotice = (message: string, variant: "success" | "danger" = "success") =>
		setNotice({ id: ++noticeId.current, message, variant });

	const activate = (user: AuthUser) => {
		updateUser.mutate(
			{ id: user.id, changes: { active: true } },
			{
				onSuccess: () => showNotice(`Activaste a ${userName(user)}.`),
				onError: (error) => showNotice(`No se pudo activar el usuario: ${errorMessage(error)}`, "danger"),
			},
		);
	};

	const confirmDeactivate = async () => {
		if (!toDeactivate || toDeactivate.role === "MASTER_ADMIN" || toDeactivate.id === currentUser?.id) return;
		try {
			await deactivateUser.mutateAsync(toDeactivate.id);
			showNotice(`Desactivaste a ${userName(toDeactivate)}.`);
			if (page > 1 && data?.items.length === 1) setPage((current) => Math.max(1, current - 1));
			setToDeactivate(null);
		} catch (error) {
			showNotice(`No se pudo desactivar el usuario: ${errorMessage(error)}`, "danger");
		}
	};

	const activeOnPage = data?.items.filter((user) => user.active).length ?? 0;

	return (
		<Container className="py-4 py-md-5">
			<nav aria-label="Ruta de navegación" className="small mb-3">
				<Link to={PATHS.admin}>Administración</Link>
				<span className="text-body-secondary"> / Usuarios</span>
			</nav>

			<header className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
				<div>
					<p className="text-uppercase small fw-semibold text-brand mb-2">Control de acceso</p>
					<h1 className="display-6 mb-2">Usuarios</h1>
					<p className="text-body-secondary mb-0">
						Administrá cuentas y permisos. Esta sección es exclusiva para Master Admin.
					</p>
				</div>
				<Button variant="primary" onClick={() => setForm({ mode: "create" })}>
					<span aria-hidden="true" className="me-2">+</span>Nuevo usuario
				</Button>
			</header>

			<section className="d-flex flex-wrap gap-3 mb-4" aria-label="Resumen de usuarios">
				<div className="border rounded-3 bg-body p-3 flex-grow-1">
					<div className="small text-body-secondary">Usuarios registrados</div>
					<div className="fs-3 fw-semibold">{data?.total ?? "—"}</div>
				</div>
				<div className="border rounded-3 bg-body p-3 flex-grow-1">
					<div className="small text-body-secondary">Activos en esta página</div>
					<div className="fs-3 fw-semibold">{data ? activeOnPage : "—"}</div>
				</div>
				<div className="border-start border-4 border-danger rounded-3 bg-body p-3 flex-grow-1">
					<div className="small text-body-secondary">Roles disponibles</div>
					<div className="fw-semibold">Master Admin · Admin · Cliente</div>
				</div>
			</section>

			{users.isPending ? (
				<div className="text-center py-5">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">Cargando usuarios…</span>
					</Spinner>
				</div>
			) : users.isError ? (
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">
						{users.error instanceof ApiError && users.error.status === 403
							? "El servidor rechazó el acceso a la gestión de usuarios. Solo Master Admin puede ingresar."
							: `No pudimos cargar los usuarios. ${errorMessage(users.error)}`}
					</span>
					<Button variant="outline-danger" onClick={() => void users.refetch()}>Reintentar</Button>
				</Alert>
			) : !data ? (
				<Alert variant="danger" role="alert">No pudimos cargar los usuarios. Probá de nuevo.</Alert>
			) : data.items.length === 0 ? (
				<div className="text-center border rounded-3 py-5 px-3">
					<p className="fs-5 fw-semibold mb-2">
						{data.total === 0 ? "Todavía no hay usuarios." : "No hay usuarios en esta página."}
					</p>
					<p className="text-body-secondary mb-3">Las cuentas se administran desde este panel.</p>
					{data.total === 0 && (
						<Button variant="primary" onClick={() => setForm({ mode: "create" })}>
							Crear el primer usuario
						</Button>
					)}
				</div>
			) : (
				<>
					<div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
						<h2 className="h5 mb-0">Directorio</h2>
						<span className="small text-body-secondary">
							{users.isPlaceholderData ? "Actualizando…" : `Página ${data.page} de ${data.totalPages || 1}`}
						</span>
					</div>
					<div className={`border rounded-3 overflow-hidden bg-body ${users.isPlaceholderData ? "opacity-50" : ""}`}>
						<Table responsive hover className="align-middle mb-0">
							<thead className="table-light">
								<tr>
									<th scope="col">Usuario</th>
									<th scope="col">Rol</th>
									<th scope="col">Estado</th>
									<th scope="col" className="text-end">Acciones</th>
								</tr>
							</thead>
							<tbody>
								{data.items.map((user) => {
									const isProtected = user.role === "MASTER_ADMIN";
									const isSelf = user.id === currentUser?.id;
									return (
										<tr key={user.id}>
											<td>
												<div className="d-flex align-items-center gap-3">
													<span
														aria-hidden="true"
														className="rounded-circle bg-body-secondary text-body fw-semibold d-inline-flex align-items-center justify-content-center flex-shrink-0"
														style={{ width: 40, height: 40 }}
													>
														{initials(user)}
													</span>
													<div className="min-w-0">
														<div className="fw-semibold text-truncate">{userName(user)}</div>
														<div className="small text-body-secondary text-break">{user.email}</div>
													</div>
												</div>
											</td>
											<td>
												<Badge bg={user.role === "MASTER_ADMIN" ? "dark" : user.role === "ADMIN" ? "primary" : "secondary"}>
													{ROLE_LABELS[user.role]}
												</Badge>
												{isProtected && <span className="small text-body-secondary ms-2">Protegido</span>}
											</td>
											<td>
												<Badge bg={user.active ? "success" : "secondary"}>
													{user.active ? "Activo" : "Inactivo"}
												</Badge>
											</td>
											<td className="text-end text-nowrap">
												<Button
													size="sm"
													variant="outline-primary"
													className="me-2"
													onClick={() => setForm({ mode: "edit", user })}
													aria-label={`Editar ${userName(user)}`}
												>
													Editar
												</Button>
												{user.active ? (
													<Button
														size="sm"
														variant="outline-danger"
														disabled={isProtected || isSelf || deactivateUser.isPending}
														onClick={() => {
															deactivateUser.reset();
															setToDeactivate(user);
														}}
														aria-label={`Desactivar ${userName(user)}`}
														title={isProtected ? "La cuenta Master Admin está protegida" : isSelf ? "No podés desactivar tu propia cuenta" : undefined}
													>
														Desactivar
													</Button>
												) : (
													<Button
														size="sm"
														variant="outline-success"
														disabled={isProtected || updateUser.isPending}
														onClick={() => activate(user)}
														aria-label={`Activar ${userName(user)}`}
													>
														Activar
													</Button>
												)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</Table>
					</div>
					{data.totalPages > 1 && (
						<Pagination className="justify-content-center mt-4" aria-label="Páginas de usuarios">
							<Pagination.Prev
								disabled={page <= 1 || users.isPlaceholderData}
								onClick={() => setPage((current) => Math.max(1, current - 1))}
							/>
							{Array.from({ length: data.totalPages }, (_, index) => index + 1).map((number) => (
								<Pagination.Item
									key={number}
									active={number === page}
									disabled={users.isPlaceholderData}
									onClick={() => setPage(number)}
								>
									{number}
								</Pagination.Item>
							))}
							<Pagination.Next
								disabled={page >= data.totalPages || users.isPlaceholderData}
								onClick={() => setPage((current) => Math.min(data.totalPages, current + 1))}
							/>
						</Pagination>
					)}
				</>
			)}

			{form && (
				<UserFormModal
					key={form.mode === "edit" ? form.user.id : "new"}
					user={form.mode === "edit" ? form.user : undefined}
					onClose={() => setForm(null)}
					onSaved={(message) => {
						setForm(null);
						showNotice(message);
					}}
				/>
			)}
			<ConfirmModal
				show={Boolean(toDeactivate)}
				title="Desactivar usuario"
				confirmLabel="Desactivar"
				pending={deactivateUser.isPending}
				error={deactivateUser.isError ? errorMessage(deactivateUser.error) : null}
				onConfirm={() => void confirmDeactivate()}
				onCancel={() => setToDeactivate(null)}
			>
				<p>
					¿Desactivar a <strong>{toDeactivate ? userName(toDeactivate) : ""}</strong>?
				</p>
				<p className="small text-body-secondary mb-0">
					La cuenta conservará sus datos, pero perderá el acceso. Esta acción es reversible y no elimina registros.
				</p>
			</ConfirmModal>
			<ToastContainer position="bottom-end" className="p-3 position-fixed">
				<Toast
					key={notice?.id}
					show={Boolean(notice)}
					onClose={() => setNotice(null)}
					delay={4500}
					autohide
					bg={notice?.variant === "danger" ? "danger" : "dark"}
				>
					<Toast.Body className="text-white" role={notice?.variant === "danger" ? "alert" : "status"}>
						{notice?.message}
					</Toast.Body>
				</Toast>
			</ToastContainer>
		</Container>
	);
}
