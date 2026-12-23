import { createElement, useMemo } from "react";
import { Alert, Button, Card, Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero.png";
import genericBackdrop from "@/assets/Generic Backdrop.jpg";
import genericBannerBackground from "@/assets/Generic Banner Background.png";
import kitCreationImage from "@/assets/Kit Creation.jpg";
import badgeLight from "@/assets/brand/badge-light.png";
import { useCategories } from "@/api/hooks/useCategories";
import { useProducts, useTopSellingProducts } from "@/api/hooks/useProducts";
import type { Product } from "@/api/types";
import { PATHS, productDetailPath } from "@/router/paths";
import "../styles/HomePage.css";

const EMPTY_PRODUCTS: Product[] = [];

function formatPrice(price: number, currency: Product["currency"]) {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency,
		maximumFractionDigits: price % 1 === 0 ? 0 : 2,
	}).format(price);
}

function categoryProduct(categoryId: string, products: Product[]) {
	return products.find((product) => {
		const productCategoryId =
			typeof product.category_id === "string" ? product.category_id : product.category_id?._id;
		return productCategoryId === categoryId;
	});
}

function rankHomeProducts(products: Product[], topSellingIds: string[], limit: number) {
	const eligible = products.filter((product) => product.active && !product.hidden);
	const featured = eligible.filter((product) => product.featured);
	const byId = new Map(eligible.map((product) => [product._id, product]));
	const seen = new Set(featured.map((product) => product._id));
	const topSelling = topSellingIds
		.map((id) => byId.get(id))
		.filter((product): product is Product => Boolean(product && !seen.has(product._id)))
		.filter((product) => {
			seen.add(product._id);
			return true;
		});
	const remaining = eligible.filter((product) => !seen.has(product._id));

	for (let index = remaining.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(Math.random() * (index + 1));
		[remaining[index], remaining[swapIndex]] = [remaining[swapIndex]!, remaining[index]!];
	}

	return [...featured, ...topSelling, ...remaining].slice(0, limit);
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
	const productsQuery = useProducts({ page: 1, limit: 50, sort: "newest" });
	const topSellingQuery = useTopSellingProducts(20);
	const categoriesQuery = useCategories();
	const catalogProducts = productsQuery.data?.items ?? EMPTY_PRODUCTS;
	const products = useMemo(
		() => rankHomeProducts(catalogProducts, topSellingQuery.data?.items.map((item) => item.productId) ?? [], 8),
		[catalogProducts, topSellingQuery.data?.items],
	);
	const categories = categoriesQuery.data?.slice(0, 4) ?? [];
	const heroProduct = products.find((product) => product.featured && product.images[0]) ?? products.find((product) => product.images[0]);
	const configuredHeroBackground = import.meta.env.VITE_HOME_HERO_BACKGROUND_URL?.trim();
	const heroBackground = configuredHeroBackground || genericBackdrop;

	return (
		<div className="home-page">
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
						<div
							className={`home-hero-image-frame${heroBackground ? " home-hero-image-frame--background" : ""}`}
							style={heroBackground ? { backgroundImage: `url("${heroBackground}")` } : undefined}
						>
							{heroProduct ? (
								<img
									src={heroProduct.images[0]!.url}
									alt={heroProduct.name}
									className="home-hero-foreground"
									fetchPriority="high"
									decoding="async"
								/>
							) : (
								<img
									src={heroImage}
									alt="Herramientas de precisión listas para el trabajo en taller"
									className="home-hero-foreground"
									fetchPriority="high"
									decoding="async"
								/>
							)}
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
								const product = categoryProduct(category._id, catalogProducts);
								const image = product?.images[0]?.url;
								return (
									<Col key={category._id}>
										<Link
											to={`${PATHS.catalog}?category=${encodeURIComponent(category._id)}`}
											className={`home-category-card${image ? "" : " home-category-card--fallback"}`}
											style={!image ? { backgroundImage: `url("${genericBannerBackground}")` } : undefined}
										>
											{image && <img src={image} alt="" loading="lazy" decoding="async" />}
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
								const image = product.images[0]?.url || genericBackdrop;
								return (
									<Col key={product._id}>
										<Card className="home-product-card h-100">
											<Link
												to={productDetailPath(product._id)}
												className="home-product-image"
												aria-label={`Ver ${product.name}`}
											>
												<span className="home-product-number">0{index + 1}</span>
												<img
													src={image}
													alt={product.name}
													loading="lazy"
													decoding="async"
												/>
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

				<section
					className="home-kit-banner"
					aria-labelledby="kit-title"
					style={{
						backgroundImage: `linear-gradient(90deg, rgba(16, 17, 19, 0.92), rgba(16, 17, 19, 0.8) 62%, rgba(46, 17, 20, 0.78)), url("${kitCreationImage}")`,
					}}
				>
					<img className="home-kit-badge" src={badgeLight} alt="Doble Eje Tools" />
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
