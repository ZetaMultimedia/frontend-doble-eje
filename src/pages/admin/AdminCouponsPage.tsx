import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Container, Form, Modal, Pagination, Placeholder, Table } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "@/api/errors";
import { AdminActionToolbar } from "@/components/admin/AdminActionToolbar";
import { useCoupons, useDeleteCoupon, useUpdateCoupon } from "@/api/hooks/useCoupons";
import { useProduct } from "@/api/hooks/useProducts";
import { useCurrentUser } from "@/store/auth.store";
import { adminDrafts } from "@/utils/adminDrafts";
import type { Coupon } from "@/api/services/coupons.service";
import { ConfirmModal } from "./catalog/ConfirmModal";
import { CouponFormModal } from "./coupons/CouponFormModal";
import { CouponImpactModal } from "./coupons/CouponImpactModal";
import { describeConditions, formatDiscount, getCouponStatus, STATUS_LABEL } from "./coupons/couponUtils";

const PAGE_SIZE = 10;

const errorMessage = (error: unknown) =>
	error instanceof ApiError ? error.message : "Algo salió mal. Probá de nuevo.";

const newDraftId = () =>
	`new-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

const draftName = (values: unknown) =>
	values && typeof values === "object" && "name" in values && typeof values.name === "string" && values.name.trim()
		? values.name
		: "Nueva promoción sin nombre";

export function AdminCouponsPage() {
	// Panel/Metrics puede enlazar a /admin/promociones?nuevo=1&usuario=ID&producto=ID&categoria=ID
	// para crear una campaña a partir de un hallazgo.
	const [searchParams, setSearchParams] = useSearchParams();
	const currentUser = useCurrentUser();
	const [page, setPage] = useState(1);
	const [editing, setEditing] = useState<Coupon | null>(null);
	const [creating, setCreating] = useState(searchParams.get("nuevo") === "1");
	const [draftId, setDraftId] = useState(searchParams.get("borrador") ?? newDraftId());
	const [draftVersion, setDraftVersion] = useState(0);
	const [toDeactivate, setToDeactivate] = useState<Coupon | null>(null);
	const [toDelete, setToDelete] = useState<Coupon | null>(null);
	const [deletePassword, setDeletePassword] = useState("");
	const [impactOf, setImpactOf] = useState<Coupon | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const targetProductId = searchParams.get("aplicar") === "producto" ? searchParams.get("producto") : null;

	const coupons = useCoupons({ page, limit: PAGE_SIZE });
	const allCoupons = useCoupons({ page: 1, limit: 100 });
	const targetProduct = useProduct(targetProductId ?? undefined);
	const update = useUpdateCoupon();
	const remove = useDeleteCoupon();
	const data = coupons.data;
	const applicableCoupons = useMemo(() => {
		const product = targetProduct.data;
		if (!product) return [];
		const categoryId = typeof product.category_id === "object" && product.category_id
			? product.category_id._id
			: product.category_id;
		const subcategoryId = typeof product.subcategory_id === "object" && product.subcategory_id
			? product.subcategory_id._id
			: product.subcategory_id;
		return (allCoupons.data?.items ?? []).filter((coupon) =>
			(coupon.productIds.length === 0 && coupon.categoryIds.length === 0 && coupon.subcategoryIds.length === 0) ||
			coupon.productIds.includes(product._id) ||
			(Boolean(categoryId) && coupon.categoryIds.includes(categoryId as string)) ||
			(Boolean(subcategoryId) && coupon.subcategoryIds.includes(subcategoryId as string)),
		);
	}, [allCoupons.data?.items, targetProduct.data]);

	const drafts = useMemo(
		() => {
			void draftVersion;
			return currentUser ? adminDrafts.coupon.list(currentUser.id) : [];
		},
		[currentUser, draftVersion],
	);

	useEffect(() => {
		const onStorage = () => setDraftVersion((current) => current + 1);
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const refreshDrafts = () => setDraftVersion((current) => current + 1);

	const prefill = {
		userId: searchParams.get("usuario") ?? undefined,
		productId: searchParams.get("producto") ?? undefined,
		categoryId: searchParams.get("categoria") ?? undefined,
	};

	const closeForm = () => {
		setCreating(false);
		setEditing(null);
		refreshDrafts();
		if (searchParams.has("nuevo")) setSearchParams({}, { replace: true });
	};

	const closeApplicable = () => {
		const next = new URLSearchParams(searchParams);
		next.delete("aplicar");
		next.delete("producto");
		setSearchParams(next, { replace: true });
	};

	const setActive = (coupon: Coupon, active: boolean, done: () => void = () => {}) =>
		update.mutate(
			{ id: coupon._id, changes: { active } },
			{
				onSuccess: () => {
					setNotice(`${coupon.name} quedó ${active ? "activo" : "desactivado"}.`);
					done();
				},
				onError: (e) => setNotice(`No se pudo cambiar el estado: ${errorMessage(e)}`),
			},
		);

	const runBulkActive = async (active: boolean) => {
		try {
			for (const id of selectedIds) {
				await update.mutateAsync({ id, changes: { active } });
			}
			setNotice(`${selectedIds.length} promoción(es) ${active ? "activada(s)" : "desactivada(s)"}.`);
			setSelectedIds([]);
		} catch (error) {
			setNotice(`No se pudo cambiar la selección: ${errorMessage(error)}`);
		}
	};

	const confirmDelete = () => {
		if (!toDelete || !deletePassword) return;
		remove.mutate(
			{ id: toDelete._id, password: deletePassword },
			{
				onSuccess: (result) => {
					setNotice(result.message);
					setToDelete(null);
					setDeletePassword("");
				},
			},
		);
	};

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
				<h1 className="h3 mb-0">Promociones y cupones</h1>
				<Button
					onClick={() => {
						setDraftId(newDraftId());
						setCreating(true);
					}}
				>
					Nueva promoción
				</Button>
			</div>

			{drafts.length > 0 && (
				<Alert variant="light" className="border" role="region" aria-label="Borradores de promociones">
					<div className="d-flex flex-wrap align-items-center gap-2 mb-2">
						<strong>Borradores de promociones</strong>
						<Badge bg="secondary">{drafts.length}</Badge>
					</div>
					<div className="d-grid gap-2">
						{drafts.map(({ couponId, draft }) => {
							const existingCoupon = data?.items.find((coupon) => coupon._id === couponId);
							const canContinue = couponId.startsWith("new-") || Boolean(existingCoupon);
							return (
								<div key={couponId} className="d-flex flex-wrap align-items-center gap-2 border rounded p-2">
									<div className="me-auto">
										<strong>{draftName(draft.values)}</strong>
										<div className="small text-body-secondary">
											{couponId.startsWith("new-") ? "Nueva promoción" : "Edición"} · guardado{" "}
											{new Date(draft.savedAt).toLocaleString("es-AR")}
										</div>
									</div>
									<Button
										size="sm"
										variant="primary"
										disabled={!canContinue}
										onClick={() => {
											setDraftId(couponId);
											if (existingCoupon) {
												setEditing(existingCoupon);
												setCreating(false);
											} else {
												setCreating(true);
											}
										}}
									>
										Continuar
									</Button>
									<Button
										size="sm"
										variant="outline-secondary"
										onClick={() => {
											if (currentUser) adminDrafts.coupon.clear(currentUser.id, couponId);
											refreshDrafts();
										}}
									>
										Descartar
									</Button>
								</div>
							);
						})}
					</div>
					{drafts.some(({ couponId }) => !couponId.startsWith("new-") && !data?.items.some((coupon) => coupon._id === couponId)) && (
						<div className="small text-body-secondary mt-2">
							Las ediciones de promociones que no están en esta página se pueden continuar desde su promoción correspondiente.
						</div>
					)}
				</Alert>
			)}

			{notice && (
				<Alert variant="success" dismissible onClose={() => setNotice(null)} role="status">
					{notice}
				</Alert>
			)}

			<AdminActionToolbar
				selectedCount={selectedIds.length}
				onClear={() => setSelectedIds([])}
				actions={[
					{ label: "Activar", variant: "outline-success", onClick: () => void runBulkActive(true) },
					{ label: "Desactivar", variant: "outline-secondary", onClick: () => void runBulkActive(false) },
				]}
			/>

			{coupons.isError && (
				<Alert variant="danger" role="alert">
					{errorMessage(coupons.error)}{" "}
					<Button size="sm" variant="outline-danger" onClick={() => coupons.refetch()}>
						Reintentar
					</Button>
				</Alert>
			)}

			{coupons.isPending && (
				<Placeholder as="div" animation="glow" aria-label="Cargando promociones">
					{Array.from({ length: 5 }, (_, i) => (
						<Placeholder key={i} xs={12} className="mb-2 py-3" />
					))}
				</Placeholder>
			)}

			{data && data.items.length === 0 && (
				<Alert variant="light" className="text-center">
					Todavía no hay promociones. Creá la primera con el botón “Nueva promoción”.
				</Alert>
			)}

			{data && data.items.length > 0 && (
				<div className="table-responsive">
					<Table hover className="align-middle">
						<thead>
							<tr>
								<th scope="col">
									<Form.Check
										aria-label="Seleccionar todas las promociones"
										checked={data.items.length > 0 && data.items.every((coupon) => selectedIds.includes(coupon._id))}
										onChange={(event) =>
											setSelectedIds(event.target.checked ? data.items.map((coupon) => coupon._id) : [])
										}
									/>
								</th>
								<th>Código</th>
								<th>Descuento</th>
								<th>Condiciones</th>
								<th>Vigencia</th>
								<th>Usos</th>
								<th>Estado</th>
								<th className="text-end">Acciones</th>
							</tr>
						</thead>
						<tbody>
							{data.items.map((c) => {
								const status = STATUS_LABEL[getCouponStatus(c)];
								return (
								<tr key={c._id}>
										<td>
											<Form.Check
												aria-label={`Seleccionar ${c.name}`}
												checked={selectedIds.includes(c._id)}
												onChange={(event) =>
													setSelectedIds((current) =>
														event.target.checked
															? [...new Set([...current, c._id])]
															: current.filter((id) => id !== c._id),
													)
												}
											/>
										</td>
										<td>
											<strong>{c.name}</strong>
											{c.description && <div className="small text-body-secondary">{c.description}</div>}
										</td>
										<td>{formatDiscount(c)}</td>
										<td className="small">{describeConditions(c).join(" · ")}</td>
										<td className="small">
											{c.startsAt ? `${new Date(c.startsAt).toLocaleDateString("es-AR")} a ` : "Hasta "}
											{new Date(c.expiration).toLocaleDateString("es-AR")}
										</td>
										<td>
											{c.usedCount} / {c.uses === false ? "∞" : c.uses}
										</td>
										<td>
											<Badge bg={status.bg}>{status.label}</Badge>
										</td>
										<td className="text-end text-nowrap">
											<Button size="sm" variant="outline-primary" className="me-1" onClick={() => setEditing(c)}>
												Editar
											</Button>
											<Button size="sm" variant="outline-info" className="me-1" onClick={() => setImpactOf(c)}>
												Impacto
											</Button>
											{c.active ? (
												<Button size="sm" variant="outline-danger" onClick={() => setToDeactivate(c)}>
													Desactivar
												</Button>
											) : (
												<>
													<Button size="sm" variant="outline-secondary" className="me-1" disabled={update.isPending} onClick={() => setActive(c, true)}>
														Activar
													</Button>
													<Button
														size="sm"
														variant="outline-danger"
														onClick={() => {
															remove.reset();
															setDeletePassword("");
															setToDelete(c);
														}}
													>
														Eliminar definitivamente
													</Button>
												</>
											)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</Table>
				</div>
			)}

			{data && data.totalPages > 1 && (
				<Pagination className="justify-content-center">
					<Pagination.Prev disabled={page <= 1} onClick={() => setPage(page - 1)} />
					<Pagination.Item active>{`${page} de ${data.totalPages}`}</Pagination.Item>
					<Pagination.Next disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} />
				</Pagination>
			)}

			{(creating || editing) && (
				<CouponFormModal
					show
					coupon={editing}
					prefill={creating ? prefill : undefined}
					draftId={draftId}
					onClose={closeForm}
					onSaved={(message) => {
						setNotice(message);
						closeForm();
					}}
				/>
			)}

			<Modal show={Boolean(targetProductId)} onHide={closeApplicable} centered size="lg">
				<Modal.Header closeButton>
					<Modal.Title>Cupones aplicables</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{targetProduct.isPending || allCoupons.isPending ? (
						<Placeholder as="div" animation="glow"><Placeholder xs={12} className="py-4" /></Placeholder>
					) : targetProduct.isError || allCoupons.isError ? (
						<Alert variant="danger">No pudimos cargar los cupones aplicables.</Alert>
					) : applicableCoupons.length === 0 ? (
						<Alert variant="light">No hay cupones configurados para este producto.</Alert>
					) : (
						<div className="d-grid gap-2">
							{applicableCoupons.map((coupon) => (
								<div key={coupon._id} className="border rounded p-3 d-flex flex-wrap align-items-center gap-2">
									<div className="me-auto">
										<strong>{coupon.name}</strong>
										<div className="small text-body-secondary">
											{coupon.discountType === "percentage" ? `${coupon.value}%` : `${coupon.value}`} · {coupon.active ? "Activo" : "Inactivo"}
										</div>
									</div>
									<Button
										size="sm"
										variant="outline-primary"
										onClick={() => {
											setEditing(coupon);
											setCreating(false);
											closeApplicable();
										}}
									>
										Editar cupón
									</Button>
								</div>
							))}
						</div>
					)}
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={closeApplicable}>Cerrar</Button>
				</Modal.Footer>
			</Modal>

			<CouponImpactModal coupon={impactOf} onClose={() => setImpactOf(null)} />

			<ConfirmModal
				show={Boolean(toDeactivate)}
				title="Desactivar promoción"
				confirmLabel="Desactivar"
				pending={update.isPending}
				error={update.isError ? errorMessage(update.error) : null}
				onConfirm={() => toDeactivate && setActive(toDeactivate, false, () => setToDeactivate(null))}
				onCancel={() => {
					update.reset();
					setToDeactivate(null);
				}}
			>
				¿Seguro que querés desactivar <strong>{toDeactivate?.name}</strong>? Los clientes dejarán de poder usarlo, pero
				los pedidos que ya lo usaron se conservan. Podés volver a activarlo cuando quieras.
			</ConfirmModal>

			<ConfirmModal
				show={Boolean(toDelete)}
				title="Eliminar promoción definitivamente"
				confirmLabel="Eliminar definitivamente"
				pending={remove.isPending}
				error={remove.isError ? errorMessage(remove.error) : null}
				onConfirm={confirmDelete}
				onCancel={() => {
					remove.reset();
					setToDelete(null);
					setDeletePassword("");
				}}
			>
				<p>
					Esta acción no se puede deshacer. Si tiene pedidos asociados, quedará oculta y pendiente de mantenimiento.
				</p>
				<p>
					<strong>{toDelete?.name}</strong>
				</p>
				<Form.Group controlId="coupon-delete-password">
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
		</Container>
	);
}
