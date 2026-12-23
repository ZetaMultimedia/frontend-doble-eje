import { useState } from "react";
import { Alert, Badge, Button, Container, Form, Pagination, Placeholder, Table } from "react-bootstrap";
import { useDeleteUser, useUpdateUser, useUsers } from "@/api/hooks/useUsers";
import type { AdminUser, UserRole } from "@/api/types";
import { ApiError } from "@/api/errors";
import { AdminActionToolbar } from "@/components/admin/AdminActionToolbar";
import { useCurrentUser } from "@/store/auth.store";
import { ConfirmModal } from "./catalog/ConfirmModal";
import { UserFormModal } from "./users/UserFormModal";

const PAGE_SIZE = 10;

const ROLE_LABEL: Record<UserRole, string> = {
	MASTER_ADMIN: "Master Admin",
	ADMIN: "Admin",
	CLIENT: "Cliente",
	DRIVER: "Chofer",
	CONTRACTOR: "Contratista",
};

const userIdOf = (user: AdminUser) => user._id ?? user.id;

const errorMessage = (error: unknown) =>
	error instanceof ApiError ? error.message : "Algo salió mal. Probá de nuevo.";

export function AdminUsersPage() {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState("");
	const [role, setRole] = useState<UserRole | "">("");
	const [active, setActive] = useState<"all" | "active" | "inactive">("all");
	const [editing, setEditing] = useState<AdminUser | null>(null);
	const [creating, setCreating] = useState(false);
	const [toDeactivate, setToDeactivate] = useState<AdminUser | null>(null);
	const [toDelete, setToDelete] = useState<AdminUser | null>(null);
	const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
	const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const currentUser = useCurrentUser();

	const users = useUsers({
		page,
		limit: PAGE_SIZE,
		search: search.trim() || undefined,
		role: role || undefined,
		active: active === "all" ? undefined : active === "active",
	});
	const update = useUpdateUser();
	const remove = useDeleteUser();

	const setUserActive = (user: AdminUser, activeValue: boolean) => {
		const id = userIdOf(user);
		update.mutate(
			{ id, changes: { active: activeValue } },
			{
				onSuccess: () => {
					setNotice({ message: `${user.name} ${user.lastname} quedó ${activeValue ? "activo" : "desactivado"}.`, error: false });
					setToDeactivate(null);
				},
				onError: (error) => setNotice({ message: errorMessage(error), error: true }),
			},
		);
	};

	const deleteUser = () => {
		if (!toDelete) return;
		remove.mutate(userIdOf(toDelete), {
			onSuccess: () => {
				setNotice({ message: `${toDelete.name} ${toDelete.lastname} fue eliminado.`, error: false });
				setToDelete(null);
			},
			onError: (error) => setNotice({ message: errorMessage(error), error: true }),
		});
	};

	const currentUserId = currentUser?.id;
	const selectableUsers =
		users.data?.items.filter((user) => user.role !== "MASTER_ADMIN" && userIdOf(user) !== currentUserId) ?? [];

	const runBulkActive = async (activeValue: boolean) => {
		try {
			for (const id of selectedIds) {
				await update.mutateAsync({ id, changes: { active: activeValue } });
			}
			setNotice({
				message: `${selectedIds.length} usuario(s) ${activeValue ? "activado(s)" : "desactivado(s)"}.`,
				error: false,
			});
			setSelectedIds([]);
		} catch (error) {
			setNotice({ message: errorMessage(error), error: true });
		}
	};

	const runBulkDelete = async () => {
		try {
			for (const id of selectedIds) await remove.mutateAsync(id);
			setNotice({ message: `${selectedIds.length} usuario(s) eliminado(s).`, error: false });
			setSelectedIds([]);
			setConfirmBulkDelete(false);
		} catch (error) {
			setNotice({ message: errorMessage(error), error: true });
		}
	};

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
				<div>
					<p className="small fw-bold text-uppercase text-danger mb-2" style={{ letterSpacing: "0.14em" }}>
						Accesos / Usuarios
					</p>
					<h1 className="h2 mb-0">Usuarios</h1>
				</div>
				<Button onClick={() => setCreating(true)}>Nuevo usuario</Button>
			</div>

			{notice && (
				<Alert
					variant={notice.error ? "danger" : "success"}
					dismissible
					onClose={() => setNotice(null)}
					role={notice.error ? "alert" : "status"}
				>
					{notice.message}
				</Alert>
			)}

			<div className="d-flex flex-column flex-md-row gap-2 mb-3">
				<Form.Control
					type="search"
					placeholder="Nombre, apellido o email"
					aria-label="Buscar usuarios"
					value={search}
					onChange={(event) => {
						setSearch(event.target.value);
						setPage(1);
					}}
				/>
				<Form.Select
					aria-label="Filtrar por rol"
					value={role}
					onChange={(event) => {
						setRole(event.target.value as UserRole | "");
						setPage(1);
					}}
					style={{ maxWidth: 220 }}
				>
					<option value="">Todos los roles</option>
								<option value="MASTER_ADMIN">Master Admin</option>
								<option value="ADMIN">Admin</option>
								<option value="CLIENT">Cliente</option>
								<option value="DRIVER">Chofer</option>
								<option value="CONTRACTOR">Contratista</option>
				</Form.Select>
				<Form.Select
					aria-label="Filtrar por estado"
					value={active}
					onChange={(event) => {
						setActive(event.target.value as "all" | "active" | "inactive");
						setPage(1);
					}}
					style={{ maxWidth: 180 }}
				>
					<option value="all">Todos</option>
					<option value="active">Activos</option>
					<option value="inactive">Inactivos</option>
				</Form.Select>
			</div>

			<AdminActionToolbar
				selectedCount={selectedIds.length}
				onClear={() => setSelectedIds([])}
				actions={[
					{ label: "Activar", variant: "outline-success", onClick: () => void runBulkActive(true) },
					{ label: "Desactivar", variant: "outline-secondary", onClick: () => void runBulkActive(false) },
					{ label: "Eliminar", variant: "outline-danger", onClick: () => setConfirmBulkDelete(true) },
				]}
			/>

			{users.isPending && (
				<Placeholder as="div" animation="glow" aria-label="Cargando usuarios">
					{Array.from({ length: 6 }, (_, index) => (
						<Placeholder key={index} xs={12} className="mb-2 py-3" />
					))}
				</Placeholder>
			)}

			{users.isError && (
				<Alert variant="danger" role="alert">
					No pudimos cargar los usuarios. {errorMessage(users.error)}{" "}
					<Button size="sm" variant="outline-danger" onClick={() => void users.refetch()}>
						Reintentar
					</Button>
				</Alert>
			)}

			{users.data && users.data.items.length === 0 && (
				<Alert variant="light" className="text-center py-5 mb-0">
					No hay usuarios que coincidan con los filtros.
				</Alert>
			)}

			{users.data && users.data.items.length > 0 && (
				<div className="table-responsive">
					<Table hover className="align-middle">
						<thead>
							<tr>
								<th scope="col">
									<Form.Check
										aria-label="Seleccionar usuarios elegibles"
										checked={selectableUsers.length > 0 && selectableUsers.every((user) => selectedIds.includes(userIdOf(user)))}
										onChange={(event) =>
											setSelectedIds(event.target.checked ? selectableUsers.map(userIdOf) : [])
										}
									/>
								</th>
								<th>Usuario</th>
								<th>Email</th>
								<th>Rol</th>
								<th>Estado</th>
								<th className="text-end">Acciones</th>
							</tr>
						</thead>
						<tbody>
							{users.data.items.map((user) => {
								const protectedMaster = user.role === "MASTER_ADMIN";
								const isSelf = userIdOf(user) === currentUserId;
								return (
								<tr key={userIdOf(user)}>
										<td>
											{protectedMaster ? (
												<span className="text-body-secondary small">Protegido</span>
											) : isSelf ? (
												<span className="text-body-secondary small">Tu cuenta</span>
											) : (
												<Form.Check
													aria-label={`Seleccionar ${user.name} ${user.lastname}`}
													checked={selectedIds.includes(userIdOf(user))}
													onChange={(event) =>
														setSelectedIds((current) =>
															event.target.checked
																? [...new Set([...current, userIdOf(user)])]
																: current.filter((id) => id !== userIdOf(user)),
														)
													}
												/>
											)}
										</td>
										<td className="fw-semibold">{user.name} {user.lastname}</td>
										<td>{user.email}</td>
										<td>
											<Badge bg={protectedMaster ? "dark" : user.role === "ADMIN" ? "danger" : "secondary"}>
												{ROLE_LABEL[user.role]}
											</Badge>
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
												className="me-1"
												onClick={() => setEditing(user)}
											>
												Editar
											</Button>
											{user.active ? (
												<Button
													size="sm"
													variant="outline-warning"
													className="me-1"
													disabled={protectedMaster || isSelf || update.isPending}
													onClick={() => setToDeactivate(user)}
												>
													Desactivar
												</Button>
											) : (
												<Button
													size="sm"
													variant="outline-secondary"
													className="me-1"
													disabled={protectedMaster || isSelf || update.isPending}
													onClick={() => setUserActive(user, true)}
												>
													Activar
												</Button>
											)}
											<Button
												size="sm"
												variant="outline-danger"
												disabled={protectedMaster || isSelf || remove.isPending}
												onClick={() => setToDelete(user)}
											>
												Eliminar
											</Button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</Table>
				</div>
			)}

			{users.data && users.data.totalPages > 1 && (
				<Pagination className="justify-content-center mt-3">
					<Pagination.Prev disabled={page <= 1} onClick={() => setPage(page - 1)} />
					<Pagination.Item active>{`${page} de ${users.data.totalPages}`}</Pagination.Item>
					<Pagination.Next disabled={page >= users.data.totalPages} onClick={() => setPage(page + 1)} />
				</Pagination>
			)}

			{(creating || editing) && (
				<UserFormModal
					user={editing}
					onClose={() => {
						setCreating(false);
						setEditing(null);
					}}
					onSaved={(message) => {
						setNotice({ message, error: false });
						setCreating(false);
						setEditing(null);
					}}
				/>
			)}

			<ConfirmModal
				show={Boolean(toDeactivate)}
				title="Desactivar usuario"
				confirmLabel="Desactivar"
				pending={update.isPending}
				onCancel={() => setToDeactivate(null)}
				onConfirm={() => toDeactivate && setUserActive(toDeactivate, false)}
			>
				<p className="mb-0">
					{toDeactivate ? `${toDeactivate.name} ${toDeactivate.lastname} perderá acceso a la plataforma.` : ""}
				</p>
			</ConfirmModal>

			<ConfirmModal
				show={Boolean(toDelete)}
				title="Eliminar usuario"
				confirmLabel="Eliminar"
				pending={remove.isPending}
				error={remove.isError ? errorMessage(remove.error) : null}
				onCancel={() => setToDelete(null)}
				onConfirm={deleteUser}
			>
				<p className="mb-0">
					{toDelete ? `Esta acción eliminará definitivamente a ${toDelete.name} ${toDelete.lastname}.` : ""}
				</p>
				<p className="small text-body-secondary mt-2 mb-0">
					Si el backend usa baja lógica, el registro quedará inactivo.
				</p>
			</ConfirmModal>

			<ConfirmModal
				show={confirmBulkDelete}
				title="Eliminar usuarios"
				confirmLabel="Eliminar"
				pending={remove.isPending}
				error={remove.isError ? errorMessage(remove.error) : null}
				onCancel={() => setConfirmBulkDelete(false)}
				onConfirm={() => void runBulkDelete()}
			>
				<p className="mb-0">
					¿Eliminar los {selectedIds.length} usuarios seleccionados?
				</p>
				<p className="small text-body-secondary mt-2 mb-0">
					Las cuentas protegidas y tu propia cuenta no están incluidas.
				</p>
			</ConfirmModal>
		</Container>
	);
}
