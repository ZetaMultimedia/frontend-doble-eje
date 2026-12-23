import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useKitCompatibility, useValidateKit } from "@/api/hooks/useKits";
import { useCategories } from "@/api/hooks/useCategories";
import { useProducts } from "@/api/hooks/useProducts";
import type { Category, Product } from "@/api/types";
import { ApiError } from "@/api/errors";
import { PATHS } from "@/router/paths";
import { useCartStore } from "@/store/cart.store";
import { formatPrice } from "@/utils/format";
import { PageBanner } from "@/components/PageBanner";
import "./KitBuilderPage.css";

function subcategoryId(product: Product) {
	return typeof product.subcategory_id === "object" && product.subcategory_id
		? product.subcategory_id._id
		: product.subcategory_id;
}

function productCategoryId(product: Product) {
	return typeof product.category_id === "object" && product.category_id
		? product.category_id._id
		: product.category_id;
}

function productCategoryName(product: Product) {
	return typeof product.category_id === "object" && product.category_id
		? product.category_id.name
		: undefined;
}

function isGeneralProduct(product: Product, generalCategoryIds: Set<string>) {
	const categoryId = productCategoryId(product);
	return Boolean(categoryId && generalCategoryIds.has(categoryId)) ||
		productCategoryName(product)?.trim().toLowerCase() === "general";
}

function parentId(category: { parent_id?: string | { _id: string } | null }) {
	return typeof category.parent_id === "object" && category.parent_id
		? category.parent_id._id
		: category.parent_id ?? null;
}

function compatibilityGroupId(product: Product, categories: Category[]) {
	const subcategory = subcategoryId(product);
	if (subcategory) {
		const parent = categories.find((category) => category._id === subcategory);
		return parentId(parent ?? {}) ?? subcategory;
	}
	return productCategoryId(product);
}

export function KitBuilderPage() {
	const navigate = useNavigate();
	const addKit = useCartStore((state) => state.addKit);
	const products = useProducts({ page: 1, limit: 50, sort: "name" });
	const categories = useCategories();
	const activeProducts = useMemo(
		() => (products.data?.items ?? []).filter((product) => product.active),
		[products.data?.items],
	);
	const availableProducts = useMemo(
		() => activeProducts.filter((product) => product.stock > 0),
		[activeProducts],
	);
	const [initialId, setInitialId] = useState("");
	const initial = activeProducts.find((product) => product._id === initialId);
	const generalCategoryIds = useMemo(
		() => new Set((categories.data ?? [])
			.filter((category) => category.isActive && category.name.trim().toLowerCase() === "general")
			.map((category) => category._id)),
		[categories.data],
	);
	const initialCategoryId = initial ? productCategoryId(initial) : null;
	const initialIsGeneral =
		Boolean(initial && !subcategoryId(initial)) &&
		Boolean(initialCategoryId && generalCategoryIds.has(initialCategoryId) ||
			(initial && isGeneralProduct(initial, generalCategoryIds)));
	const compatibility = useKitCompatibility(initialId || undefined);
	const validateKit = useValidateKit();
	const [quantities, setQuantities] = useState<Record<string, number>>({});
	const [validationMessage, setValidationMessage] = useState<string | null>(null);

	const compatibleSubcategories = useMemo(() => {
		const subcategories = (categories.data ?? []).filter(
			(category) => category.isActive && parentId(category),
		);
		if (initial && !subcategoryId(initial)) {
			const categoryId = productCategoryId(initial);
			if (!categoryId) return [];
			const parent = categories.data?.find((category) => category._id === categoryId && category.isActive);
			if (parent) return [parent];
			const category = typeof initial.category_id === "object" ? initial.category_id : null;
			return [{ _id: categoryId, name: category?.name ?? "General" }];
		}
		const ids = compatibility.data?.subcategoryIds ?? [];
		const parents = (categories.data ?? []).filter(
			(category) => category.isActive && !parentId(category) && ids.includes(category._id),
		);
		return [
			...subcategories.filter((category) => ids.includes(category._id)),
			...parents,
		];
	}, [categories.data, compatibility.data?.subcategoryIds, initial]);

	const compatibleProducts = useMemo(
		() => {
			const selectedGroups = new Set(
				availableProducts
					.filter((product) => (quantities[product._id] ?? 0) > 0)
					.map((product) => compatibilityGroupId(product, categories.data ?? []))
					.filter((id): id is string => Boolean(id)),
			);
			const selectedSubcategories = new Set(
				availableProducts
					.filter((product) => (quantities[product._id] ?? 0) > 0)
					.map((product) => subcategoryId(product) ?? productCategoryId(product))
					.filter((id): id is string => Boolean(id)),
			);
			return availableProducts.filter((product) => {
				if (initial && initialIsGeneral) {
					return product._id !== initial._id && (
						isGeneralProduct(product, generalCategoryIds)
					);
				}
				const group = compatibilityGroupId(product, categories.data ?? []);
				const productSubcategory = subcategoryId(product) ?? productCategoryId(product);
				const selectedDifferentProductInGroup = group &&
					selectedGroups.has(group) &&
					!selectedSubcategories.has(productSubcategory ?? "") &&
					(quantities[product._id] ?? 0) === 0;
				if (selectedDifferentProductInGroup) return false;
				const id = subcategoryId(product);
				if (id) {
					const productSubcategory = categories.data?.find((category) => category._id === id);
					const productParent = productSubcategory ? parentId(productSubcategory) : null;
					return compatibleSubcategories.some((category) =>
						category._id === id || (productParent && category._id === productParent),
					);
				}
				return !subcategoryId(initial ?? product) &&
					compatibleSubcategories.some((category) => category._id === productCategoryId(product));
			});
		},
		[availableProducts, categories.data, compatibleSubcategories, generalCategoryIds, initial, initialIsGeneral, quantities],
	);

	const selectedComponents = compatibleProducts
		.filter((product) => (quantities[product._id] ?? 0) > 0)
		.map((product) => ({
			productId: product._id,
			quantity: Math.min(quantities[product._id] ?? 0, product.stock),
		}));

	const allComponents = initial
		? [{ productId: initial._id, quantity: 1 }, ...selectedComponents]
		: [];

	const currency = allComponents.length
		? activeProducts.find((product) => product._id === allComponents[0]?.productId)?.currency
		: undefined;
	const mixedCurrency =
		currency && allComponents.some((part) => {
			const product = activeProducts.find((item) => item._id === part.productId);
			return product?.currency !== currency;
		});
	const total = allComponents.reduce((sum, part) => {
		const product = activeProducts.find((item) => item._id === part.productId);
		return sum + (product ? product.price * part.quantity : 0);
	}, 0);

	const setQuantity = (product: Product, value: number) => {
		setValidationMessage(null);
		setQuantities((current) => ({
			...current,
			[product._id]: Math.max(0, Math.min(Math.trunc(value), product.stock)),
		}));
	};

	const validate = async () => {
		setValidationMessage(null);
		if (!initial || selectedComponents.length === 0) {
			setValidationMessage("Elegí al menos un componente compatible.");
			return;
		}
		try {
			const result = await validateKit.mutateAsync({
				productId: initial._id,
				product_id: initial._id,
				kit_id: compatibility.data?.kitId,
				quantity: 1,
				components: allComponents.map((part) => ({
					product_id: part.productId,
					quantity: part.quantity,
				})),
			});
			if (result.valid === false || result.invalid === true) {
				const details = Array.isArray(result.errors)
					? result.errors
						.map((error) => typeof error === "string" ? error : String((error as { message?: unknown }).message ?? ""))
						.filter(Boolean)
						.filter((message, index, messages) => messages.indexOf(message) === index)
						.join(" ")
					: "";
				setValidationMessage(result.message ?? result.reason ?? (details || "El kit no cumple las reglas actuales."));
				return;
			}
			const id = addKit(
				{
					name: `Kit ${initial.name}`,
					components: allComponents,
					kit_id: compatibility.data?.kitId,
					ruleRevision: result.ruleRevision ?? result.rule_revision ?? compatibility.data?.ruleRevision,
				},
				1,
			);
			if (id) navigate(PATHS.cart);
		} catch (error) {
			setValidationMessage(
				error instanceof ApiError && !error.isNetworkError
					? error.fieldErrors.kit ??
						error.fieldErrors.components ??
						(Array.isArray((error.data as { errors?: unknown[] } | undefined)?.errors)
							? (error.data as { errors: { message?: unknown }[] }).errors
								.map((item) => String(item.message ?? ""))
								.filter(Boolean)
								.join(" ")
							: error.message)
					: "No pudimos validar el kit con el servidor. Probá nuevamente.",
			);
		}
	};

	return (
		<main className="kit-page">
			<Container className="py-4 py-md-5">
				<PageBanner
					section="CONFIGURADOR"
					title="Armá tu kit."
					description="Una base. Partes compatibles. Stock confirmado."
					index="02"
				/>

				<Row className="g-4 align-items-start">
					<Col xs={12} lg={8}>
						<section className="kit-panel mb-4" aria-labelledby="kit-base-title">
							<div className="kit-panel__header">
								<span className="kit-panel__number">01</span>
								<div>
									<h2 id="kit-base-title" className="h5 mb-1">Elegí la base</h2>
									<p className="text-body-secondary mb-0">El producto inicial define las compatibilidades.</p>
								</div>
							</div>
							<Form.Select
								value={initialId}
								onChange={(event) => {
									setInitialId(event.target.value);
									setQuantities({});
									setValidationMessage(null);
								}}
								aria-label="Producto inicial"
								className="kit-base-select"
							>
								<option value="">Seleccionar producto inicial</option>
								{activeProducts.map((product) => (
									<option key={product._id} value={product._id}>
										{product.name} — {formatPrice(product.price, product.currency)}{product.stock <= 0 ? " (sin stock)" : ""}
									</option>
								))}
							</Form.Select>
							{products.isError && (
								<Alert variant="danger" className="mt-3 mb-0">
									No pudimos cargar los productos del catálogo. Actualizá la página e intentá nuevamente.
								</Alert>
							)}
							{!products.isPending && !products.isError && activeProducts.length === 0 && (
								<Alert variant="warning" className="mt-3 mb-0">
									No hay productos activos para usar como base. Activá al menos un producto en el catálogo.
								</Alert>
							)}
							{!products.isPending && !products.isError && activeProducts.length > 0 && availableProducts.length === 0 && (
								<Alert variant="warning" className="mt-3 mb-0">
									Hay productos activos, pero ninguno tiene stock disponible.
								</Alert>
							)}

							{compatibility.isPending && initialId && (
								<div className="d-flex align-items-center gap-2 mt-3 text-body-secondary">
									<Spinner size="sm" /> Consultando compatibilidades…
								</div>
							)}
							{compatibility.isError && (
								<Alert variant="danger" className="mt-3 mb-0">
									No pudimos cargar las compatibilidades del producto.
								</Alert>
							)}
						</section>

						<section className="kit-panel" aria-labelledby="kit-components-title">
							<div className="kit-panel__header">
								<span className="kit-panel__number">02</span>
								<div>
									<h2 id="kit-components-title" className="h5 mb-1">Sumá componentes</h2>
									<p className="text-body-secondary mb-0">
										{initial
											? `${compatibleSubcategories.length} sub-categorías compatibles`
											: "Primero elegí el producto inicial"}
									</p>
								</div>
							</div>

							{!initial && (
								<div className="kit-empty">
									<span aria-hidden="true">+</span>
									<p className="mb-0">Las opciones compatibles aparecerán acá.</p>
								</div>
							)}

							{initial && compatibleSubcategories.map((subcategory) => {
								const items = compatibleProducts.filter((product) =>
									subcategoryId(product)
										? subcategoryId(product) === subcategory._id ||
											parentId(categories.data?.find((category) => category._id === subcategoryId(product)) ?? {}) === subcategory._id
										: productCategoryId(product) === subcategory._id,
								);
								return (
									<div className="kit-subcategory" key={subcategory._id}>
										<div className="kit-subcategory__title">
											<h3 className="h6 mb-0">{subcategory.name}</h3>
											<Badge bg="secondary">{items.length} opciones</Badge>
										</div>
										{items.length === 0 ? (
											<p className="small text-body-secondary mb-0">Sin productos activos con stock.</p>
										) : (
											<div className="d-grid gap-2">
												{items.map((product) => {
													const quantity = quantities[product._id] ?? 0;
													return (
														<Card className="kit-product border-0" key={product._id}>
															<Card.Body className="d-flex flex-wrap align-items-center gap-3 p-3">
																<div className="kit-product__image">
																	{product.images[0] ? (
																		<img src={product.images[0].url} alt="" />
																	) : (
																		<span>DE</span>
																	)}
																</div>
																<div className="me-auto">
																	<div className="fw-semibold">{product.name}</div>
																	<div className="small text-body-secondary">
																		{formatPrice(product.price, product.currency)} · Stock {product.stock}
																	</div>
																</div>
																<div className="kit-quantity">
																	<Button
																		variant="outline-secondary"
																		aria-label={`Restar ${product.name}`}
																		disabled={quantity <= 0}
																		onClick={() => setQuantity(product, quantity - 1)}
																	>
																		−
																	</Button>
																	<Form.Control
																		type="number"
																		min={0}
																		max={product.stock}
																		value={quantity}
																		onChange={(event) => setQuantity(product, Number(event.target.value))}
																		aria-label={`Cantidad de ${product.name}`}
																	/>
																	<Button
																		variant="outline-secondary"
																		aria-label={`Sumar ${product.name}`}
																		disabled={quantity >= product.stock}
																		onClick={() => setQuantity(product, quantity + 1)}
																	>
																		+
																	</Button>
																</div>
															</Card.Body>
														</Card>
													);
												})}
											</div>
										)}
									</div>
								);
							})}
						</section>
					</Col>

					<Col xs={12} lg={4}>
						<Card className="kit-summary border-0 shadow-sm position-sticky" style={{ top: "1rem" }}>
							<Card.Body className="p-4">
								<p className="kit-summary__label mb-2">RESUMEN DEL KIT</p>
								<h2 className="h5 mb-3">{initial ? `Kit ${initial.name}` : "Kit sin configurar"}</h2>

								{initial && (
									<div className="kit-summary__line mb-3">
										<span>Base</span>
										<strong>1 × {initial.name}</strong>
									</div>
								)}
								{selectedComponents.map((part) => {
									const product = activeProducts.find((item) => item._id === part.productId)!;
									return (
										<div className="kit-summary__line" key={part.productId}>
											<span>{product.name}</span>
											<strong>{part.quantity} ×</strong>
										</div>
									);
								})}

								{mixedCurrency && (
									<Alert variant="warning" className="small mt-3 mb-0">
										Los componentes deben usar una sola moneda.
									</Alert>
								)}

								{validationMessage && (
									<Alert variant="danger" className="small mt-3 mb-0" role="alert">
										{validationMessage}
									</Alert>
								)}

								{initial && currency && !mixedCurrency && (
									<div className="kit-summary__total">
										<span>Total estimado</span>
										<strong>{formatPrice(total, currency)}</strong>
									</div>
								)}

								<Button
									variant="primary"
									size="lg"
									className="w-100 mt-3"
									disabled={
										!initial ||
										selectedComponents.length === 0 ||
										mixedCurrency ||
										validateKit.isPending ||
										compatibility.isLoading
									}
									onClick={() => void validate()}
								>
									{validateKit.isPending ? <Spinner size="sm" /> : "Validar y agregar"}
								</Button>
								<Link to={PATHS.catalog} className="d-block text-center small mt-3">
									Volver al catálogo
								</Link>
							</Card.Body>
						</Card>
					</Col>
				</Row>
			</Container>
		</main>
	);
}
