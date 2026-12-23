import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Col, Form, Pagination, Row, Spinner, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { ApiError } from "@/api/errors";
import { useCategories, useCreateCategory, useUpdateCategory } from "@/api/hooks/useCategories";
import {
	useCreateProduct,
	useDeleteProduct,
	useDuplicateProduct,
	usePermanentDeleteProduct,
	useProducts,
	useUpdateProduct,
} from "@/api/hooks/useProducts";
import type { Product, ProductSort } from "@/api/types";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { productDetailPath } from "@/router/paths";
import { formatPrice, productCategoryName, productSubcategoryName } from "@/utils/format";
import { parseCatalogImport, toProductInput } from "@/utils/catalogImport";
import { AdminActionToolbar } from "@/components/admin/AdminActionToolbar";
import { AdminActionIcon } from "@/components/admin/AdminActionIcon";
import { ConfirmModal } from "./ConfirmModal";
import { ProductFormModal } from "./ProductFormModal";
import { readStorage, STORAGE_KEYS, writeStorage } from "@/utils/storage";

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const LOW_STOCK = 5;
const DEFAULT_CATEGORY_NAME = "General";
const DEFAULT_CATEGORY_DESCRIPTION = "Categoría predeterminada";

type FormState = { mode: "create" } | { mode: "edit"; product: Product } | null;

function errorMessage(error: unknown) {
	return error instanceof ApiError ? error.message : "Algo salió mal. Probá de nuevo.";
}

const DEFAULT_CATALOG_PREFERENCES = {
	search: "",
	pageSize: 10 as (typeof PAGE_SIZE_OPTIONS)[number],
	sort: "newest" as ProductSort,
	category: "",
};

type CatalogPreferences = typeof DEFAULT_CATALOG_PREFERENCES;

function isCatalogPreferences(value: unknown): value is CatalogPreferences {
	if (!value || typeof value !== "object") return false;
	const preferences = value as Partial<CatalogPreferences>;
	return (
		typeof preferences.search === "string" &&
		(PAGE_SIZE_OPTIONS as readonly number[]).includes(preferences.pageSize ?? -1) &&
		["newest", "price_asc", "price_desc", "name"].includes(preferences.sort ?? "") &&
		typeof preferences.category === "string"
	);
}

export function ProductsTab({
	onNotice,
	onApplyCoupon,
}: {
	onNotice: (message: string) => void;
	onApplyCoupon: (productId: string) => void;
}) {
	const [preferences, setPreferences] = useState<CatalogPreferences>(() =>
		readStorage("session", STORAGE_KEYS.adminCatalogPreferences, DEFAULT_CATALOG_PREFERENCES, isCatalogPreferences),
	);
	const { search, pageSize, sort, category } = preferences;
	const [page, setPage] = useState(1);
	const [binView, setBinView] = useState(false);
	const [form, setForm] = useState<FormState>(null);
	const [toDelete, setToDelete] = useState<Product | null>(null);
	const [toPermanentDelete, setToPermanentDelete] = useState<Product | null>(null);
	const [hardDeletePassword, setHardDeletePassword] = useState("");
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const debouncedSearch = useDebouncedValue(search.trim());

	useEffect(() => {
		writeStorage("session", STORAGE_KEYS.adminCatalogPreferences, preferences);
	}, [preferences]);

	const products = useProducts({
		page,
		limit: pageSize,
		search: debouncedSearch || undefined,
		category: category || undefined,
		sort,
		includeInactive: true,
		inactiveOnly: binView,
	});
	const categories = useCategories({ includeInactive: true });
	const createCategory = useCreateCategory();
	const updateCategory = useUpdateCategory();
	const deleteProduct = useDeleteProduct();
	const permanentDeleteProduct = usePermanentDeleteProduct();
	const updateProduct = useUpdateProduct();
	const createProduct = useCreateProduct();
	const duplicateProduct = useDuplicateProduct();
	const [preparingCreate, setPreparingCreate] = useState(false);
	const [importingCatalog, setImportingCatalog] = useState(false);
	const catalogImportInput = useRef<HTMLInputElement | null>(null);

	const data = products.data;
	const filtering = Boolean(debouncedSearch || category);
	const updatePreference = <K extends keyof CatalogPreferences>(key: K, value: CatalogPreferences[K]) => {
		setPreferences((current) => ({ ...current, [key]: value }));
	};

	const toggleSort = (field: "name" | "price") => {
		updatePreference(
			"sort",
			field === "name" ? (sort === "name" ? "newest" : "name") : sort === "price_asc" ? "price_desc" : "price_asc",
		);
		setPage(1);
	};

	const openCreateProduct = async () => {
		setPreparingCreate(true);
		try {
			const result = categories.data ? { data: categories.data } : await categories.refetch();
			const availableCategories = result.data?.filter((item) => item.isActive) ?? [];
			if (availableCategories.length === 0) {
				const existingDefault = result.data?.find(
					(item) => item.name.trim().toLowerCase() === DEFAULT_CATEGORY_NAME.toLowerCase(),
				);
				if (existingDefault) {
					if (!existingDefault.isActive) {
						await updateCategory.mutateAsync({
							id: existingDefault._id,
							changes: { isActive: true },
						});
					}
				} else {
					await createCategory.mutateAsync({
						name: DEFAULT_CATEGORY_NAME,
						description: DEFAULT_CATEGORY_DESCRIPTION,
						isActive: true,
					});
				}
				await categories.refetch();
			}
			setForm({ mode: "create" });
		} catch (error) {
			onNotice(`No se pudo preparar la categoría ${DEFAULT_CATEGORY_NAME}: ${errorMessage(error)}`);
		} finally {
			setPreparingCreate(false);
		}
	};

	const reactivate = (product: Product) => {
		updateProduct.mutate(
			{ id: product._id, changes: { active: true } },
			{
				onSuccess: () => onNotice(`"${product.name}" vuelve a estar visible en la tienda.`),
				onError: (error) => onNotice(`No se pudo reactivar: ${errorMessage(error)}`),
			},
		);
	};

	const confirmDelete = () => {
		if (!toDelete) return;
		deleteProduct.mutate(toDelete._id, {
			onSuccess: () => {
				onNotice(`Eliminaste "${toDelete.name}" de la tienda.`);
				setToDelete(null);
			},
		});
	};

	const confirmPermanentDelete = () => {
		if (!toPermanentDelete || !hardDeletePassword) return;
		permanentDeleteProduct.mutate(
			{ id: toPermanentDelete._id, password: hardDeletePassword },
			{
				onSuccess: (result) => {
					onNotice(result.message ?? `Eliminaste definitivamente "${toPermanentDelete.name}".`);
					setToPermanentDelete(null);
					setHardDeletePassword("");
				},
			},
		);
	};

	const runBulkStatus = async (active: boolean) => {
		try {
			for (const id of selectedIds) {
				await updateProduct.mutateAsync({ id, changes: { active } });
			}
			onNotice(`${selectedIds.length} producto(s) ${active ? "activado(s)" : "desactivado(s)"}.`);
			setSelectedIds([]);
		} catch (error) {
			onNotice(`No se pudo actualizar la selección: ${errorMessage(error)}`);
		}
	};

	const runBulkDelete = async () => {
		if (!window.confirm(`¿Eliminar ${selectedIds.length} producto(s)?`)) return;
		try {
			for (const id of selectedIds) await deleteProduct.mutateAsync(id);
			onNotice(`${selectedIds.length} producto(s) eliminado(s).`);
			setSelectedIds([]);
		} catch (error) {
			onNotice(`No se pudo eliminar la selección: ${errorMessage(error)}`);
		}
	};

	const runBulkFlag = async (field: "featured" | "hidden", value: boolean) => {
		try {
			for (const id of selectedIds) {
				await updateProduct.mutateAsync({ id, changes: { [field]: value } });
			}
			onNotice(`${selectedIds.length} producto(s) actualizado(s).`);
			setSelectedIds([]);
		} catch (error) {
			onNotice(`No se pudo actualizar la selección: ${errorMessage(error)}`);
		}
	};

	const importCatalog = async (file?: File) => {
		if (!file) return;
		setImportingCatalog(true);
		try {
			if (file.size > 10 * 1024 * 1024) throw new Error("El archivo no puede superar los 10 MB.");
			const rows = parseCatalogImport(await file.text(), file.name);
			if (rows.length > 500) throw new Error("La importación está limitada a 500 productos.");
			const existingCategories = categories.data ?? (await categories.refetch()).data ?? [];
			const categoryIds = new Map(existingCategories.map((item) => [item.name.trim().toLowerCase(), item._id]));
			for (const categoryName of [...new Set(rows.map((row) => row.category))]) {
				const key = categoryName.trim().toLowerCase();
				if (!categoryIds.has(key)) {
					const created = await createCategory.mutateAsync({
						name: categoryName.trim(),
						description: "Importada desde catálogo",
						isActive: true,
					});
					categoryIds.set(key, created._id);
				}
			}
			for (const row of rows) {
				const categoryId = categoryIds.get(row.category.trim().toLowerCase());
				if (!categoryId) throw new Error(`No se pudo resolver la categoría "${row.category}".`);
				await createProduct.mutateAsync(toProductInput(row, categoryId));
			}
			onNotice(`Importaste ${rows.length} producto(s) y sus categorías faltantes.`);
			await categories.refetch();
			await products.refetch();
		} catch (error) {
			onNotice(`No se pudo importar el catálogo: ${errorMessage(error)}`);
		} finally {
			setImportingCatalog(false);
			if (catalogImportInput.current) catalogImportInput.current.value = "";
		}
	};

	// If a filter or a deletion leaves the current page empty, go back one.
	if (data && page > 1 && data.items.length === 0 && data.totalPages > 0 && page > data.totalPages) {
		setPage(data.totalPages);
	}

	return (
		<>
			<div className="d-flex gap-2 mb-3" role="group" aria-label="Vista del catálogo">
				<Button variant={!binView ? "primary" : "outline-primary"} onClick={() => { setBinView(false); setPage(1); }}>
					Catálogo
				</Button>
				<Button variant={binView ? "secondary" : "outline-secondary"} onClick={() => { setBinView(true); setPage(1); }}>
					Papelera
				</Button>
			</div>
			<AdminActionToolbar
				selectedCount={selectedIds.length}
				onClear={() => setSelectedIds([])}
				actions={[
					{ label: "Activar", variant: "outline-success", onClick: () => void runBulkStatus(true) },
					{ label: "Desactivar", variant: "outline-secondary", onClick: () => void runBulkStatus(false) },
					{ label: "Destacar", variant: "outline-warning", onClick: () => void runBulkFlag("featured", true) },
					{ label: "Ocultar", variant: "outline-secondary", onClick: () => void runBulkFlag("hidden", true) },
					{ label: "Eliminar", variant: "outline-danger", onClick: () => void runBulkDelete() },
				]}
			/>
			<Row className="g-2 align-items-end mb-3">
				<input
					ref={catalogImportInput}
					type="file"
					accept=".csv,.json,.xml,text/csv,application/json,application/xml,text/xml"
					className="visually-hidden"
					aria-label="Importar catálogo"
					onChange={(event) => void importCatalog(event.currentTarget.files?.[0])}
				/>
				<Col xs={12} md={5}>
					<Form.Group controlId="admin-products-search">
						<Form.Label className="small text-body-secondary mb-1">Buscar</Form.Label>
						<Form.Control
							type="search"
							placeholder="Nombre del producto"
							value={search}
							maxLength={100}
							onChange={(event) => {
								updatePreference("search", event.target.value);
								setPage(1);
							}}
						/>
					</Form.Group>
				</Col>
				<Col xs={12} sm={7} md={4}>
					<Form.Group controlId="admin-products-category">
						<Form.Label className="small text-body-secondary mb-1">Categoría</Form.Label>
						<Form.Select
							value={category}
							onChange={(event) => {
								updatePreference("category", event.target.value);
								setPage(1);
							}}
						>
							<option value="">Todas</option>
							{categories.data?.map((item) => (
								<option key={item._id} value={item._id}>
									{item.name}
									{item.isActive ? "" : " (inactiva)"}
								</option>
							))}
						</Form.Select>
					</Form.Group>
				</Col>
				<Col xs={12} sm={5} md={3}>
					<Form.Group controlId="admin-products-page-size">
						<Form.Label className="small text-body-secondary mb-1">Productos por página</Form.Label>
						<Form.Select
							value={pageSize}
							onChange={(event) => {
								updatePreference("pageSize", Number(event.target.value) as (typeof PAGE_SIZE_OPTIONS)[number]);
								setPage(1);
							}}
						>
							{PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}
						</Form.Select>
					</Form.Group>
				</Col>
				<Col xs={12} sm={12} md={3} className="d-grid">
					<div className="d-flex gap-2">
						<Button
							variant="outline-primary"
							onClick={() => catalogImportInput.current?.click()}
							disabled={importingCatalog}
						>
							{importingCatalog ? "Importando…" : "Importar"}
						</Button>
						<Button variant="primary" onClick={() => void openCreateProduct()} disabled={preparingCreate || importingCatalog}>
							{preparingCreate ? "Preparando categoría…" : "Nuevo producto"}
						</Button>
					</div>
				</Col>
			</Row>

			{products.isError && !products.isFetching ? (
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">No pudimos cargar los productos. {errorMessage(products.error)}</span>
					<Button variant="outline-primary" onClick={() => void products.refetch()}>
						Reintentar
					</Button>
				</Alert>
			) : !data ? (
				<div className="d-flex justify-content-center py-5">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">Cargando productos…</span>
					</Spinner>
				</div>
			) : data.items.length === 0 ? (
				<div className="text-center py-5 border rounded">
					<p className="mb-3 text-body-secondary">
						{filtering
							? "No hay productos que coincidan con la búsqueda."
							: "Todavía no hay productos cargados."}
					</p>
					{filtering ? (
						<Button
							variant="outline-secondary"
							onClick={() => {
								updatePreference("search", "");
								updatePreference("category", "");
								setPage(1);
							}}
						>
							Limpiar filtros
						</Button>
					) : (
						<Button variant="primary" onClick={() => void openCreateProduct()} disabled={preparingCreate}>
							Cargar el primer producto
						</Button>
					)}
				</div>
			) : (
				<>
					<div className="d-flex flex-wrap gap-3 small text-body-secondary mb-2" aria-live="polite">
						<span><strong>{data.total}</strong> productos totales</span>
						<span><strong>{data.featuredTotal}</strong> destacados</span>
						<span><strong>{data.hiddenTotal}</strong> ocultos</span>
						<span><strong>{data.items.filter((product) => product.active).length}</strong> activos en esta página</span>
						<span><strong>{data.items.filter((product) => !product.active).length}</strong> inactivos en esta página</span>
						{products.isPlaceholderData && " · actualizando…"}
					</div>
					<div className={products.isPlaceholderData ? "opacity-50" : undefined}>
						<Table responsive hover className="align-middle admin-products-table">
							<thead>
								<tr>
									<th scope="col">
										<Form.Check
											aria-label="Seleccionar todos los productos de la página"
											checked={data.items.length > 0 && data.items.every((product) => selectedIds.includes(product._id))}
											onChange={(event) =>
												setSelectedIds(event.target.checked ? data.items.map((product) => product._id) : [])
											}
										/>
									</th>
									<th scope="col" className="visually-hidden">
										Imagen
									</th>
									<th scope="col">
										<Button variant="link" className="p-0 text-reset text-decoration-none" onClick={() => toggleSort("name")}>
											Producto {sort === "name" ? "↑" : ""}
										</Button>
									</th>
									<th scope="col">Categoría</th>
									<th scope="col">Subcategoría</th>
									<th scope="col" className="text-end">
										<Button variant="link" className="p-0 text-reset text-decoration-none" onClick={() => toggleSort("price")}>
											Precio {sort === "price_asc" ? "↑" : sort === "price_desc" ? "↓" : ""}
										</Button>
									</th>
									<th scope="col" className="text-end">
										Stock
									</th>
									<th scope="col">Estado</th>
									<th scope="col" className="text-end">
										Acciones
									</th>
								</tr>
							</thead>
							<tbody>
								{data.items.map((product) => (
									<tr key={product._id}>
										<td>
											<Form.Check
												aria-label={`Seleccionar ${product.name}`}
												checked={selectedIds.includes(product._id)}
												onChange={(event) =>
													setSelectedIds((current) =>
														event.target.checked
															? [...new Set([...current, product._id])]
															: current.filter((id) => id !== product._id),
													)
												}
											/>
										</td>
										<td style={{ width: 64 }}>
											{product.images[0] ? (
												<img
													src={product.images[0].url}
													alt=""
													width={48}
													height={48}
													className="rounded border object-fit-cover"
												/>
											) : (
												<div
													className="rounded border bg-body-tertiary"
													style={{ width: 48, height: 48 }}
													aria-hidden="true"
												/>
											)}
										</td>
										<td>
											<Button
												variant="link"
												className="admin-product-name fw-semibold"
												onClick={() => setForm({ mode: "edit", product })}
												aria-label={`Editar ${product.name}`}
											>
												{product.name}
											</Button>
										</td>
										<td>{productCategoryName(product) ?? "Sin categoría"}</td>
										<td>{productSubcategoryName(product) ?? "—"}</td>
										<td className="text-end text-nowrap admin-products-actions">
											{formatPrice(product.price, product.currency)}
										</td>
										<td className="text-end">
											<span
												className={
													product.stock === 0
														? "text-danger fw-semibold"
														: product.stock <= LOW_STOCK
															? "text-warning-emphasis fw-semibold"
															: undefined
												}
											>
												{product.stock}
											</span>
										</td>
										<td className="admin-products-state">
											<div className="admin-products-state__badges">
												{product.active ? (
													<Badge bg="success" title="Activo"><AdminActionIcon kind="visibility" /><span className="visually-hidden">Activo</span></Badge>
												) : (
													<Badge bg="secondary" title="Inactivo"><AdminActionIcon kind="visibility" /><span className="visually-hidden">Inactivo</span></Badge>
												)}
												{product.featured && <Badge bg="warning" text="dark" title="Destacado"><AdminActionIcon kind="feature" /><span className="visually-hidden">Destacado</span></Badge>}
												{product.hidden && <Badge bg="dark" title="Oculto"><AdminActionIcon kind="visibility" /><span className="visually-hidden">Oculto</span></Badge>}
											</div>
										</td>
										<td className="text-end text-nowrap">
											<Button
												size="sm"
												variant="outline-success"
												className="me-1"
												onClick={() => onApplyCoupon(product._id)}
												aria-label={`Aplicar cupón a ${product.name}`}
											>
												<AdminActionIcon kind="coupon" />
											</Button>
											<Button
												size="sm"
												variant={product.featured ? "warning" : "outline-warning"}
												className="me-1"
												onClick={() =>
													updateProduct.mutate(
														{ id: product._id, changes: { featured: !product.featured } },
														{ onError: (error) => onNotice(errorMessage(error)) },
													)
												}
												aria-label={product.featured ? `Quitar destacado de ${product.name}` : `Destacar ${product.name}`}
												title={product.featured ? "Quitar destacado" : "Destacar"}
											>
												<AdminActionIcon kind="feature" />
											</Button>
											<Button
												size="sm"
												variant="outline-secondary"
												className="me-1"
												onClick={() =>
													updateProduct.mutate(
														{ id: product._id, changes: { hidden: !product.hidden } },
														{ onError: (error) => onNotice(errorMessage(error)) },
													)
												}
												aria-label={product.hidden ? `Mostrar ${product.name}` : `Ocultar ${product.name}`}
												title={product.hidden ? "Mostrar" : "Ocultar"}
											>
												<AdminActionIcon kind="visibility" />
											</Button>
											<Button
												size="sm"
												variant="outline-info"
												className="me-1"
												disabled={duplicateProduct.isPending}
												onClick={() =>
													duplicateProduct.mutate(product._id, {
														onSuccess: (duplicate) => onNotice(`Duplicaste "${duplicate.name}".`),
														onError: (error) => onNotice(`No se pudo duplicar: ${errorMessage(error)}`),
													})
												}
												aria-label={`Duplicar ${product.name}`}
												title="Duplicar"
											>
												<AdminActionIcon kind="duplicate" />
											</Button>
											<Button
												size="sm"
												variant="outline-primary"
												className="me-1"
												onClick={() => setForm({ mode: "edit", product })}
												aria-label={`Editar ${product.name}`}
											>
												<AdminActionIcon kind="edit" />
											</Button>
											{product.active ? (
												<>
													<Link
														to={productDetailPath(product._id)}
														className="btn btn-sm btn-outline-secondary me-1"
														aria-label={`Ver ${product.name} en la tienda`}
													>
														<AdminActionIcon kind="view" />
													</Link>
													<Button
														size="sm"
														variant="outline-danger"
														onClick={() => {
															deleteProduct.reset();
															setToDelete(product);
														}}
														aria-label={`Eliminar ${product.name}`}
													>
														<AdminActionIcon kind="delete" />
													</Button>
												</>
											) : (
												<>
													<Button
														size="sm"
														variant="outline-success"
														disabled={updateProduct.isPending}
														onClick={() => reactivate(product)}
														aria-label={`Reactivar ${product.name}`}
													>
														Reactivar
													</Button>
													{binView && (
														<Button
															size="sm"
															variant="outline-danger"
															className="ms-1"
															onClick={() => {
																permanentDeleteProduct.reset();
																setHardDeletePassword("");
																setToPermanentDelete(product);
															}}
														>
															Eliminar definitivamente
														</Button>
													)}
												</>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</Table>
					</div>

					{data.totalPages > 1 && (
						<Pagination className="justify-content-center" aria-label="Páginas de productos">
							<Pagination.Prev
								disabled={page <= 1}
								onClick={() => setPage(page - 1)}
								aria-label="Página anterior"
							/>
							{Array.from({ length: data.totalPages }, (_, index) => index + 1).map((number) => (
								<Pagination.Item
									key={number}
									active={number === page}
									onClick={() => setPage(number)}
								>
									{number}
								</Pagination.Item>
							))}
							<Pagination.Next
								disabled={page >= data.totalPages}
								onClick={() => setPage(page + 1)}
								aria-label="Página siguiente"
							/>
						</Pagination>
					)}
				</>
			)}

			{form && (
				<ProductFormModal
					key={form.mode === "edit" ? form.product._id : "new"}
					product={form.mode === "edit" ? form.product : undefined}
					categories={categories.data ?? []}
					onClose={() => setForm(null)}
					onSaved={(message) => {
						setForm(null);
						onNotice(message);
					}}
				/>
			)}

			<ConfirmModal
				show={Boolean(toDelete)}
				title="Eliminar producto"
				confirmLabel="Eliminar"
				pending={deleteProduct.isPending}
				error={deleteProduct.isError ? errorMessage(deleteProduct.error) : null}
				onConfirm={confirmDelete}
				onCancel={() => setToDelete(null)}
			>
				<p className="mb-2">
					¿Eliminar <strong>{toDelete?.name}</strong> de la tienda?
				</p>
				<p className="small text-body-secondary mb-0">
					Deja de mostrarse en el catálogo, pero las compras anteriores lo siguen mostrando. Queda
					como inactivo y podés reactivarlo cuando quieras.
				</p>
			</ConfirmModal>
			<ConfirmModal
				show={Boolean(toPermanentDelete)}
				title="Eliminar definitivamente"
				confirmLabel="Eliminar definitivamente"
				pending={permanentDeleteProduct.isPending}
				error={permanentDeleteProduct.isError ? errorMessage(permanentDeleteProduct.error) : null}
				onConfirm={confirmPermanentDelete}
				onCancel={() => {
					setToPermanentDelete(null);
					setHardDeletePassword("");
					permanentDeleteProduct.reset();
				}}
			>
				<p>Esta acción no se puede deshacer.</p>
				<p>
					Se eliminará permanentemente <strong>{toPermanentDelete?.name}</strong> de la base de datos.
				</p>
				<Form.Group controlId="hard-delete-password">
					<Form.Label>Confirmá tu contraseña de administrador</Form.Label>
					<Form.Control
						type="password"
						autoComplete="current-password"
						value={hardDeletePassword}
						onChange={(event) => setHardDeletePassword(event.target.value)}
						minLength={8}
						maxLength={72}
					/>
				</Form.Group>
			</ConfirmModal>
		</>
	);
}
