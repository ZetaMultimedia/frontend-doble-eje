import { useState } from "react";
import { Alert, Badge, Button, Form, Spinner, Table } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import { useCategories, useDeleteCategory, useUpdateCategory } from "@/api/hooks/useCategories";
import type { Category } from "@/api/types";
import { AdminActionToolbar } from "@/components/admin/AdminActionToolbar";
import { CategoryFormModal } from "./CategoryFormModal";
import { ConfirmModal } from "./ConfirmModal";

type FormState = { mode: "create" } | { mode: "edit"; category: Category } | null;

function errorMessage(error: unknown) {
	if (error instanceof ApiError && error.status === 409) {
		return "Esta categoría tiene productos asociados, así que no se puede eliminar. Desactivala para ocultarla de la tienda.";
	}
	return error instanceof ApiError ? error.message : "Algo salió mal. Probá de nuevo.";
}

export function CategoriesTab({
	onNotice,
	onApplyCoupon,
}: {
	onNotice: (message: string) => void;
	onApplyCoupon: (categoryId: string) => void;
}) {
	const categories = useCategories({ includeInactive: true });
	const updateCategory = useUpdateCategory();
	const deleteCategory = useDeleteCategory();
	const [form, setForm] = useState<FormState>(null);
	const [toDelete, setToDelete] = useState<Category | null>(null);
	const [deletePassword, setDeletePassword] = useState("");
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	const toggleActive = (category: Category) => {
		const isActive = !category.isActive;
		updateCategory.mutate(
			{ id: category._id, changes: { isActive } },
			{
				onSuccess: () =>
					onNotice(
						isActive
							? `La categoría "${category.name}" está activa.`
							: `Desactivaste la categoría "${category.name}".`,
					),
				onError: (error) => onNotice(`No se pudo cambiar el estado: ${errorMessage(error)}`),
			},
		);
	};

	const confirmDelete = () => {
		if (!toDelete || !deletePassword) return;
		deleteCategory.mutate({ id: toDelete._id, password: deletePassword }, {
			onSuccess: (result) => {
				onNotice(result.message ?? `Procesaste la categoría "${toDelete.name}".`);
				setToDelete(null);
				setDeletePassword("");
			},
		});
	};

	const runBulkStatus = async (isActive: boolean) => {
		try {
			for (const id of selectedIds) {
				await updateCategory.mutateAsync({ id, changes: { isActive } });
			}
			onNotice(`${selectedIds.length} categoría(s) ${isActive ? "activada(s)" : "desactivada(s)"}.`);
			setSelectedIds([]);
		} catch (error) {
			onNotice(`No se pudo actualizar la selección: ${errorMessage(error)}`);
		}
	};

	const runBulkDelete = async () => {
		if (!window.confirm(`¿Eliminar ${selectedIds.length} categoría(s)?`)) return;
		const password = window.prompt("Confirmá tu contraseña de administrador para continuar.");
		if (!password) return;
		try {
			for (const id of selectedIds) await deleteCategory.mutateAsync({ id, password });
			onNotice(`${selectedIds.length} categoría(s) eliminada(s).`);
			setSelectedIds([]);
		} catch (error) {
			onNotice(`No se pudo eliminar la selección: ${errorMessage(error)}`);
		}
	};

	return (
		<>
			<AdminActionToolbar
				selectedCount={selectedIds.length}
				onClear={() => setSelectedIds([])}
				actions={[
					{ label: "Activar", variant: "outline-success", onClick: () => void runBulkStatus(true) },
					{ label: "Desactivar", variant: "outline-secondary", onClick: () => void runBulkStatus(false) },
					{ label: "Eliminar", variant: "outline-danger", onClick: () => void runBulkDelete() },
				]}
			/>
			<div className="d-flex flex-wrap align-items-center gap-2 mb-3">
				<p className="small text-body-secondary mb-0 me-auto">
					Las categorías inactivas no se muestran en la tienda ni se pueden elegir en productos nuevos.
				</p>
				<Button variant="primary" onClick={() => setForm({ mode: "create" })}>
					Nueva categoría
				</Button>
			</div>

			{categories.isPending ? (
				<div className="d-flex justify-content-center py-5">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">Cargando categorías…</span>
					</Spinner>
				</div>
			) : categories.isError ? (
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">
						No pudimos cargar las categorías. {errorMessage(categories.error)}
					</span>
					<Button variant="outline-primary" onClick={() => void categories.refetch()}>
						Reintentar
					</Button>
				</Alert>
			) : categories.data.length === 0 ? (
				<div className="text-center py-5 border rounded">
					<p className="mb-3 text-body-secondary">Todavía no hay categorías.</p>
					<Button variant="primary" onClick={() => setForm({ mode: "create" })}>
						Crear la primera categoría
					</Button>
				</div>
			) : (
				<Table responsive hover className="align-middle">
					<thead>
						<tr>
							<th scope="col">
								<Form.Check
									aria-label="Seleccionar todas las categorías"
									checked={categories.data.length > 0 && categories.data.every((category) => selectedIds.includes(category._id))}
									onChange={(event) =>
										setSelectedIds(event.target.checked ? categories.data.map((category) => category._id) : [])
									}
								/>
							</th>
							<th scope="col">Nombre</th>
							<th scope="col">Descripción</th>
							<th scope="col">Estado</th>
							<th scope="col" className="text-end">
								Acciones
							</th>
						</tr>
					</thead>
					<tbody>
						{categories.data.map((category) => (
							<tr key={category._id}>
								<td>
									<Form.Check
										aria-label={`Seleccionar ${category.name}`}
										checked={selectedIds.includes(category._id)}
										onChange={(event) =>
											setSelectedIds((current) =>
												event.target.checked
													? [...new Set([...current, category._id])]
													: current.filter((id) => id !== category._id),
											)
										}
									/>
								</td>
								<td className="fw-semibold">{category.name}</td>
								<td className="text-body-secondary small">{category.description || "—"}</td>
								<td>
									{category.isActive ? (
										<Badge bg="success">Activa</Badge>
									) : (
										<Badge bg="secondary">Inactiva</Badge>
									)}
								</td>
								<td className="text-end text-nowrap">
									<Button
										size="sm"
										variant="outline-success"
										className="me-1"
										onClick={() => onApplyCoupon(category._id)}
										aria-label={`Aplicar cupón a ${category.name}`}
									>
										Aplicar cupón
									</Button>
									<Button
										size="sm"
										variant="outline-primary"
										className="me-1"
										onClick={() => setForm({ mode: "edit", category })}
										aria-label={`Editar ${category.name}`}
									>
										Editar
									</Button>
									<Button
										size="sm"
										variant={category.isActive ? "outline-secondary" : "outline-success"}
										className="me-1"
										disabled={updateCategory.isPending}
										onClick={() => toggleActive(category)}
										aria-label={`${category.isActive ? "Desactivar" : "Activar"} ${category.name}`}
									>
										{category.isActive ? "Desactivar" : "Activar"}
									</Button>
									<Button
										size="sm"
										variant="outline-danger"
										onClick={() => {
											deleteCategory.reset();
											setDeletePassword("");
											setToDelete(category);
										}}
										aria-label={`Eliminar ${category.name}`}
									>
										Eliminar
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</Table>
			)}

			{form && (
				<CategoryFormModal
					key={form.mode === "edit" ? form.category._id : "new"}
					category={form.mode === "edit" ? form.category : undefined}
					onClose={() => setForm(null)}
					onSaved={(message) => {
						setForm(null);
						onNotice(message);
					}}
				/>
			)}

			<ConfirmModal
				show={Boolean(toDelete)}
				title="Eliminar categoría"
				confirmLabel="Eliminar"
				pending={deleteCategory.isPending}
				error={deleteCategory.isError ? errorMessage(deleteCategory.error) : null}
				onConfirm={confirmDelete}
				onCancel={() => setToDelete(null)}
			>
				<p className="mb-2">
					¿Eliminar la categoría <strong>{toDelete?.name}</strong>?
				</p>
				<p className="small text-body-secondary mb-0">
					Si tiene productos asociados, se mantendrá oculta y quedará pendiente de la revisión de mantenimiento.
				</p>
				<Form.Group controlId="category-delete-password" className="mt-3">
					<Form.Label>Confirmá tu contraseña de administrador</Form.Label>
					<Form.Control
						type="password"
						autoComplete="current-password"
						value={deletePassword}
						onChange={(event) => setDeletePassword(event.target.value)}
						minLength={8}
						maxLength={72}
					/>
				</Form.Group>
			</ConfirmModal>
		</>
	);
}
