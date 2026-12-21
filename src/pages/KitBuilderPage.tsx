import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useKitCompatibility, useValidateKit } from "@/api/hooks/useKits";
import { kitErrorMessage } from "@/api/services/kits.service";
import { useCategories } from "@/api/hooks/useCategories";
import { useProducts } from "@/api/hooks/useProducts";
import type { Product } from "@/api/types";
import { ApiError } from "@/api/errors";
import { PATHS } from "@/router/paths";
import { useCartStore } from "@/store/cart.store";
import { formatPrice } from "@/utils/format";
import "./KitBuilderPage.css";

function categoryId(product: Product) {
	return typeof product.category_id === "object" && product.category_id
		? product.category_id._id
		: product.category_id;
}

// Compatible products are grouped by their subcategory.
function subcategoryOf(product: Product) {
	const sub = product.subcategory_id;
	if (sub && typeof sub === "object") return sub._id;
	return sub ?? categoryId(product);
}

function parentId(category: { parent_id?: string | null }) {
	return category.parent_id ?? null;
}

export function KitBuilderPage() {
	const navigate = useNavigate();
	const addKit = useCartStore((state) => state.addKit);
	// The backend lists up to 50 products per page.
	const products = useProducts({ page: 1, limit: 50, sort: "name" });
	const categories = useCategories();
	const activeProducts = useMemo(
		() => (products.data?.items ?? []).filter((product) => product.active && product.stock > 0),
		[products.data?.items],
	);
	const [initialId, setInitialId] = useState("");
	const initial = activeProducts.find((product) => product._id === initialId);
	// A base can belong to more than one kit: the customer picks which.
	const [chosenKitId, setChosenKitId] = useState("");
	const compatibility = useKitCompatibility(initialId || undefined, chosenKitId || undefined);
	const kits = compatibility.data?.kits ?? [];
	const kitId = chosenKitId || kits[0]?._id;
	const validateKit = useValidateKit();
	const [quantities, setQuantities] = useState<Record<string, number>>({});
	const [validationMessage, setValidationMessage] = useState<string | null>(null);

	const compatibleSubcategories = useMemo(() => {
		const subcategories = (categories.data ?? []).filter(
			(category) => category.isActive && parentId(category),
		);
		const ids = compatibility.data?.subcategoryIds ?? [];
		return subcategories.filter((category) => ids.includes(category._id));
	}, [categories.data, compatibility.data?.subcategoryIds]);

	const compatibleProducts = useMemo(
		() =>
			(compatibility.data?.items ?? []).filter(
				(product) => product.active !== false && product.stock > 0 && product._id !== initialId,
			),
		[compatibility.data?.items, initialId],
	);
	// Every product shown on the page, for prices and names in the summary.
	const productById = useMemo(
		() => new Map([...activeProducts, ...compatibleProducts].map((product) => [product._id, product])),
		[activeProducts, compatibleProducts],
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

	const currency = allComponents.length ? productById.get(allComponents[0]!.productId)?.currency : undefined;
	const mixedCurrency =
		currency && allComponents.some((part) => productById.get(part.productId)?.currency !== currency);
	const total = allComponents.reduce((sum, part) => {
		const product = productById.get(part.productId);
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
		if (!kitId) {
			setValidationMessage("Este producto no forma parte de ningún kit.");
			return;
		}
		try {
			const result = await validateKit.mutateAsync({
				kit_id: kitId,
				quantity: 1,
				components: allComponents.map((part) => ({
					product_id: part.productId,
					quantity: part.quantity,
				})),
			});
			if (result.valid === false) {
				setValidationMessage(kitErrorMessage(result));
				return;
			}
			const kitName = kits.find((kit) => kit._id === kitId)?.name;
			const id = addKit({ name: kitName ?? `Kit ${initial.name}`, kitId, components: allComponents }, 1);
			if (id) navigate(PATHS.cart);
		} catch (error) {
			setValidationMessage(
				error instanceof ApiError && !error.isNetworkError
					? error.fieldErrors.kit ?? error.fieldErrors.components ?? error.message
					: "No pudimos validar el kit con el servidor. Probá nuevamente.",
			);
		}
	};

	return (
		<main className="kit-page">
			<Container className="py-4 py-md-5">
				<header className="kit-heading mb-4 mb-lg-5">
					<p className="kit-heading__eyebrow mb-2">DOBLE EJE <span>/</span> CONFIGURADOR</p>
					<div className="d-flex flex-wrap justify-content-between align-items-end gap-3">
						<div>
							<h1 className="kit-heading__title mb-2">Armá tu kit.</h1>
							<p className="kit-heading__lead mb-0">Una base. Partes compatibles. Stock confirmado.</p>
						</div>
						<div className="kit-heading__step" aria-label="Paso 1 de 2">
							<span>01</span><i /><span>02</span>
						</div>
					</div>
				</header>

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
									setChosenKitId("");
									setQuantities({});
									setValidationMessage(null);
								}}
								aria-label="Producto inicial"
								className="kit-base-select"
							>
								<option value="">Seleccionar producto inicial</option>
								{activeProducts.map((product) => (
									<option key={product._id} value={product._id}>
										{product.name} — {formatPrice(product.price, product.currency)}
									</option>
								))}
							</Form.Select>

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
							{initial && compatibility.isSuccess && kits.length === 0 && (
								<Alert variant="info" className="mt-3 mb-0">
									Este producto no forma parte de ningún kit. Elegí otra base.
								</Alert>
							)}
							{kits.length > 1 && (
								<Form.Select
									className="mt-3"
									aria-label="Kit"
									value={kitId ?? ""}
									onChange={(event) => {
										setChosenKitId(event.target.value);
										setQuantities({});
										setValidationMessage(null);
									}}
								>
									{kits.map((kit) => (
										<option key={kit._id} value={kit._id}>
											{kit.name}
										</option>
									))}
								</Form.Select>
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
								const items = compatibleProducts.filter((product) => subcategoryOf(product) === subcategory._id);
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
									const product = productById.get(part.productId)!;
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
										!kitId ||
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
