import { createElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero.png";
import { PATHS, productDetailPath } from "@/router/paths";
import "../styles/HomePage.css";

interface ProductImage {
	url: string;
	public_id: string;
}

interface HomeProduct {
	_id: string;
	name: string;
	description: string;
	price: number;
	currency: "ARS" | "USD";
	stock: number;
	category_id: string;
	images: ProductImage[];
}

interface HomeCategory {
	_id: string;
	name: string;
	description: string;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function parseProductImage(image: unknown): ProductImage {
	if (
		!isRecord(image) ||
		typeof image.url !== "string" ||
		typeof image.public_id !== "string"
	) {
		throw new Error("La respuesta de productos contiene imágenes inválidas.");
	}

	return { url: image.url, public_id: image.public_id };
}

function parseProducts(payload: unknown): HomeProduct[] {
	if (!isRecord(payload) || !Array.isArray(payload.items)) {
		throw new Error("La respuesta de productos no tiene el formato esperado.");
	}

	return payload.items.map((item: unknown) => {
		if (
			!isRecord(item) ||
			typeof item._id !== "string" ||
			typeof item.name !== "string" ||
			typeof item.description !== "string" ||
			typeof item.price !== "number" ||
			(item.currency !== "ARS" && item.currency !== "USD") ||
			typeof item.stock !== "number" ||
			typeof item.category_id !== "string" ||
			!Array.isArray(item.images)
		) {
			throw new Error("La respuesta de productos contiene datos inválidos.");
		}

		return {
			_id: item._id,
			name: item.name,
			description: item.description,
			price: item.price,
			currency: item.currency,
			stock: item.stock,
			category_id: item.category_id,
			images: item.images.map(parseProductImage),
		};
	});
}

function parseCategories(payload: unknown): HomeCategory[] {
	if (!isRecord(payload) || !Array.isArray(payload.data)) {
		throw new Error("La respuesta de categorías no tiene el formato esperado.");
	}

	return payload.data.map((item: unknown) => {
		if (
			!isRecord(item) ||
			typeof item._id !== "string" ||
			typeof item.name !== "string" ||
			typeof item.description !== "string"
		) {
			throw new Error("La respuesta de categorías contiene datos inválidos.");
		}

		return {
			_id: item._id,
			name: item.name,
			description: item.description,
		};
	});
}

async function fetchProducts(signal: AbortSignal): Promise<HomeProduct[]> {
	const response = await fetch(`${API_URL}/products?page=1&limit=8&sort=newest`, {
		credentials: "include",
		signal,
	});
	if (!response.ok) throw new Error("No pudimos cargar los productos.");
	const payload: unknown = await response.json();
	return parseProducts(payload);
}

async function fetchCategories(signal: AbortSignal): Promise<HomeCategory[]> {
	const response = await fetch(`${API_URL}/categories`, {
		credentials: "include",
		signal,
	});
	if (!response.ok) throw new Error("No pudimos cargar las categorías.");
	const payload: unknown = await response.json();
	return parseCategories(payload);
}

function formatPrice(price: number, currency: HomeProduct["currency"]) {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency,
		maximumFractionDigits: price % 1 === 0 ? 0 : 2,
	}).format(price);
}

function categoryProduct(categoryId: string, products: HomeProduct[]) {
	return products.find((product) => product.category_id === categoryId);
}

function SectionHeading({
	id,
	kicker,
	title,
	href,
	linkLabel,
}: {
	id: string;
	kicker: string;
	title: string;
	href?: string;
	linkLabel?: string;
}) {
	return createElement(
		"div",
		{ className: "home-section-heading" },
		createElement(
			"div",
			null,
			createElement("p", { className: "home-kicker mb-2" }, kicker),
			createElement("h2", { id, className: "home-section-title mb-0" }, title),
		),
		href && linkLabel
			? createElement(
				Link,
				{ className: "home-text-link", to: href },
				linkLabel,
				" ",
				createElement("span", { "aria-hidden": "true" }, "↗"),
			)
			: null,
	);
}

function ProductsLoading() {
	return (
		<Row xs={2} lg={4} className="g-3 g-lg-4" role="status" aria-busy="true">
			<span className="visually-hidden">Cargando productos…</span>
			{Array.from({ length: 4 }, (_, index) => (
				<Col key={index}>
					<div className="home-product-skeleton" />
				</Col>
			))}
		</Row>
	);
}

export function HomePage() {
	const productsQuery = useQuery({
		queryKey: ["home", "products"],
		queryFn: ({ signal }) => fetchProducts(signal),
	});
	const categoriesQuery = useQuery({
		queryKey: ["home", "categories"],
		queryFn: ({ signal }) => fetchCategories(signal),
	});
	const products = productsQuery.data ?? [];
	const categories = categoriesQuery.data?.slice(0, 4) ?? [];

	return (
		<div className="home-page" data-bs-theme="dark">
			<Container className="home-container">
				<section className="home-hero" aria-labelledby="home-title">
					<div className="home-hero-copy">
						<p className="home-kicker home-hero-kicker">
							<span className="home-live-dot" />
							HERRAMIENTAS PARA EL TRABAJO REAL
						</p>
						<h1 id="home-title">
							HERRAMIENTAS
							<br />
							PARA CADA
							<br />
							<span>DESAFÍO.</span>
						</h1>
						<p className="home-hero-description">
							Equipamiento de precisión para talleres y profesionales. Encontrá
							lo que necesitás, armá tu kit y recibilo cuando te quede cómodo.
						</p>
						<div className="home-hero-actions">
							<Link className="btn btn-primary btn-lg" to={PATHS.catalog}>
								Explorar catálogo <span aria-hidden="true">→</span>
							</Link>
							<Link className="btn home-btn-secondary btn-lg" to={PATHS.kit}>
								Armar mi kit <span aria-hidden="true">↗</span>
							</Link>
						</div>
						<div className="home-hero-note">
							<span>01</span> PRECISIÓN DE TALLER <i />
							<span>02</span> RESPALDO DOBLE EJE
						</div>
					</div>

					<div className="home-hero-visual">
						<div className="home-hero-image-frame">
							<img
								src={heroImage}
								alt="Herramientas de precisión listas para el trabajo en taller"
								fetchPriority="high"
								decoding="async"
							/>
							<div className="home-image-stamp">
								<span>DE / 01</span>
								<span>INDUSTRIAL GRADE</span>
							</div>
						</div>
						<div className="home-hero-caption">
							<span className="home-live-dot" />
							<span>LISTAS PARA TU PRÓXIMO PROYECTO</span>
							<span className="home-caption-mark">↗</span>
						</div>
					</div>
					<div className="home-hero-index" aria-hidden="true">
						01<span>/</span>03
					</div>
				</section>

				<section className="home-section home-categories" aria-labelledby="categories-title">
					<SectionHeading
						id="categories-title"
						kicker="ENCONTRÁ TU LÍNEA"
						title="Categorías destacadas"
						href={PATHS.catalog}
						linkLabel="Ver catálogo"
					/>
					{categoriesQuery.isPending ? (
						<Row xs={2} lg={4} className="g-2 g-lg-3" role="status" aria-busy="true">
							<span className="visually-hidden">Cargando categorías…</span>
							{Array.from({ length: 4 }, (_, index) => (
								<Col key={index}>
									<div className="home-category-skeleton" />
								</Col>
							))}
						</Row>
					) : categoriesQuery.isError ? (
						<Alert variant="danger" className="home-query-alert">
							<span>No pudimos cargar las categorías.</span>
							<Button
								variant="outline-primary"
								size="sm"
								onClick={() => void categoriesQuery.refetch()}
							>
								Reintentar
							</Button>
						</Alert>
					) : categories.length === 0 ? (
						<p className="home-empty-state">Todavía no hay categorías disponibles.</p>
					) : (
						<Row xs={2} lg={4} className="g-2 g-lg-3">
							{categories.map((category, index) => {
								const product = categoryProduct(category._id, products);
								const image = product?.images[0]?.url;
								return (
									<Col key={category._id}>
										<Link
											to={`${PATHS.catalog}?category=${encodeURIComponent(category._id)}`}
											className="home-category-card"
										>
											{image && (
												<img
													src={image}
													alt=""
													loading="lazy"
													decoding="async"
												/>
											)}
											<span className="home-category-index">
												0{index + 1} / DOBLE EJE
											</span>
											<div className="home-category-content">
												<h3>{category.name}</h3>
												{category.description && <p>{category.description}</p>}
												<span className="home-category-arrow" aria-hidden="true">
													↗
												</span>
											</div>
										</Link>
									</Col>
								);
							})}
						</Row>
					)}
				</section>

				<section className="home-section home-products" aria-labelledby="products-title">
					<SectionHeading
						id="products-title"
						kicker="SELECCIÓN DE TALLER"
						title="Productos destacados"
						href={PATHS.catalog}
						linkLabel="Ir al catálogo"
					/>
					{productsQuery.isPending ? (
						<ProductsLoading />
					) : productsQuery.isError ? (
						<Alert variant="danger" className="home-query-alert">
							<span>No pudimos cargar los productos.</span>
							<Button
								variant="outline-primary"
								size="sm"
								onClick={() => void productsQuery.refetch()}
							>
								Reintentar
							</Button>
						</Alert>
					) : products.length === 0 ? (
						<p className="home-empty-state">Todavía no hay productos disponibles.</p>
					) : (
						<Row xs={2} lg={4} className="g-2 g-lg-4">
							{products.slice(0, 4).map((product, index) => {
								const image = product.images[0]?.url;
								return (
									<Col key={product._id}>
										<Card className="home-product-card h-100">
											<Link
												to={productDetailPath(product._id)}
												className="home-product-image"
												aria-label={`Ver ${product.name}`}
											>
												<span className="home-product-number">0{index + 1}</span>
												{image ? (
													<img
														src={image}
														alt={product.name}
														loading="lazy"
														decoding="async"
													/>
												) : (
													<span className="home-image-placeholder">DE</span>
												)}
											</Link>
											<Card.Body>
												<p className="home-product-stock">
													<span className={product.stock > 0 ? "in-stock" : "out-stock"} />
													{product.stock > 0
														? `${product.stock} unidades disponibles`
														: "Consultar disponibilidad"}
												</p>
												<Card.Title as="h3">
													<Link to={productDetailPath(product._id)}>
														{product.name}
													</Link>
												</Card.Title>
												<Card.Text>{product.description}</Card.Text>
												<div className="home-product-bottom">
													<strong>{formatPrice(product.price, product.currency)}</strong>
													<Link
														to={productDetailPath(product._id)}
														className="home-product-open"
														aria-label={`Ver detalle de ${product.name}`}
													>
														↗
													</Link>
												</div>
											</Card.Body>
										</Card>
									</Col>
								);
							})}
						</Row>
					)}
				</section>

				<section className="home-kit-banner" aria-labelledby="kit-title">
					<div className="home-kit-art" aria-hidden="true">
						<div className="home-kit-orbit home-kit-orbit-one" />
						<div className="home-kit-orbit home-kit-orbit-two" />
						<span>KIT<br />/ DE</span>
					</div>
					<div className="home-kit-copy">
						<p className="home-kicker mb-2">UNA SOLUCIÓN, A TU MEDIDA</p>
						<h2 id="kit-title">ARMÁ TU KIT.<br />HACÉ QUE RINDA.</h2>
						<p>
							Combiná herramientas y accesorios para tu oficio. Nosotros te
							ayudamos a encontrar el equipo justo para cada trabajo.
						</p>
						<Link className="btn btn-primary" to={PATHS.kit}>
							Empezar a armar mi kit <span aria-hidden="true">→</span>
						</Link>
					</div>
					<span className="home-kit-watermark" aria-hidden="true">DE / KIT BUILDER</span>
				</section>

				<section className="home-section home-benefits" aria-label="Cómo funciona Doble Eje">
					<div className="home-benefit">
						<span className="home-benefit-number">01</span>
						<div>
							<h2>Comprá online</h2>
							<p>Elegí desde el catálogo y resolvé tu compra en pocos pasos.</p>
						</div>
						<span className="home-benefit-mark" aria-hidden="true">↗</span>
					</div>
					<div className="home-benefit">
						<span className="home-benefit-number">02</span>
						<div>
							<h2>Kits a medida</h2>
							<p>Armá una combinación pensada para tu taller y tu forma de trabajar.</p>
						</div>
						<span className="home-benefit-mark" aria-hidden="true">↗</span>
					</div>
					<div className="home-benefit">
						<span className="home-benefit-number">03</span>
						<div>
							<h2>Entregas coordinadas</h2>
							<p>Consultá días y zonas disponibles para recibir o retirar tu pedido.</p>
						</div>
						<span className="home-benefit-mark" aria-hidden="true">↗</span>
					</div>
				</section>
			</Container>
		</div>
	);
}
