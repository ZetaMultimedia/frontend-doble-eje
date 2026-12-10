import { useEffect, useState } from "react";
import { Alert, Badge, Button, Col, Container, Form, InputGroup, Row, Spinner } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import logo from "@/assets/brand/logo-dark.svg";
import { PATHS } from "@/router/paths";

// Shape returned by GET /api/products/:id (category populated with its name).
interface ProductImage {
	url: string;
	public_id: string;
}

interface Product {
	_id: string;
	name: string;
	description: string;
	price: number;
	currency: "ARS" | "USD";
	stock: number;
	category_id: { _id: string; name: string } | string | null;
	images: ProductImage[];
}

type LoadState =
	| { kind: "loading" }
	| { kind: "ready"; product: Product }
	| { kind: "not-found" }
	| { kind: "error" };

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";
const LOW_STOCK = 5;

// TODO (23 - feat/api-client): move this request to the products service.
async function fetchProduct(id: string, signal: AbortSignal): Promise<LoadState> {
	const res = await fetch(`${API_URL}/products/${encodeURIComponent(id)}`, {
		credentials: "include",
		signal,
	});
	// 400 = malformed id, 404 = missing or inactive: both read as "not found".
	if (res.status === 404 || res.status === 400) return { kind: "not-found" };
	if (!res.ok) return { kind: "error" };
	return { kind: "ready", product: (await res.json()) as Product };
}

function formatPrice(price: number, currency: Product["currency"]) {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency,
		maximumFractionDigits: price % 1 === 0 ? 0 : 2,
	}).format(price);
}

function categoryName(category: Product["category_id"]) {
	return category && typeof category === "object" ? category.name : null;
}

export function ProductDetailPage() {
	const { id = "" } = useParams();
	const [reloadKey, setReloadKey] = useState(0);
	// The result is tagged with the request it answers, so "loading" is derived:
	// a new id or a retry shows the spinner until its own result arrives.
	const requestKey = `${id}:${reloadKey}`;
	const [result, setResult] = useState<{ key: string; state: LoadState } | null>(null);
	const state: LoadState = result?.key === requestKey ? result.state : { kind: "loading" };

	useEffect(() => {
		const controller = new AbortController();
		fetchProduct(id, controller.signal)
			.then((loaded) => setResult({ key: requestKey, state: loaded }))
			.catch((error: unknown) => {
				if (!controller.signal.aborted) {
					console.error("Error al cargar el producto", error);
					setResult({ key: requestKey, state: { kind: "error" } });
				}
			});
		return () => controller.abort();
	}, [id, requestKey]);

	if (state.kind === "loading") {
		return (
			<Container className="py-5 d-flex justify-content-center">
				<Spinner animation="border" role="status">
					<span className="visually-hidden">Cargando producto…</span>
				</Spinner>
			</Container>
		);
	}

	if (state.kind === "not-found") {
		return (
			<Container className="py-5 text-center">
				<h1 className="h2">Producto no encontrado</h1>
				<p className="text-body-secondary">
					El producto que buscás no existe o ya no está disponible.
				</p>
				<Link to={PATHS.catalog} className="btn btn-primary">
					Ver catálogo
				</Link>
			</Container>
		);
	}

	if (state.kind === "error") {
		return (
			<Container className="py-5">
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">No pudimos cargar el producto. Probá de nuevo en un momento.</span>
					<Button variant="outline-primary" onClick={() => setReloadKey((key) => key + 1)}>
						Reintentar
					</Button>
				</Alert>
			</Container>
		);
	}

	// key: a different product starts with the first image and quantity 1.
	return <ProductDetail key={state.product._id} product={state.product} />;
}

function ProductDetail({ product }: { product: Product }) {
	const [selectedImage, setSelectedImage] = useState(0);
	const [quantity, setQuantity] = useState(1);
	const category = categoryName(product.category_id);
	const inStock = product.stock > 0;
	const image = product.images[selectedImage] ?? product.images[0];

	const setClampedQuantity = (value: number) => {
		if (Number.isNaN(value)) return;
		setQuantity(Math.min(Math.max(Math.trunc(value), 1), Math.max(product.stock, 1)));
	};

	return (
		<Container className="py-4 py-md-5">
			<nav aria-label="breadcrumb" className="mb-4">
				<ol className="breadcrumb mb-0">
					<li className="breadcrumb-item">
						<Link to={PATHS.catalog}>Catálogo</Link>
					</li>
					{category && <li className="breadcrumb-item">{category}</li>}
					<li className="breadcrumb-item active" aria-current="page">
						{product.name}
					</li>
				</ol>
			</nav>

			<Row className="g-4 g-lg-5">
				<Col xs={12} md={6}>
					<div className="ratio ratio-1x1 bg-body-tertiary border rounded overflow-hidden">
						{image ? (
							<img
								src={image.url}
								alt={product.name}
								className="w-100 h-100"
								style={{ objectFit: "contain" }}
							/>
						) : (
							<div className="d-flex flex-column align-items-center justify-content-center text-body-secondary">
								<img src={logo} alt="" width={96} height={112} className="opacity-50 mb-2" />
								<span className="small">Sin imagen</span>
							</div>
						)}
					</div>

					{product.images.length > 1 && (
						<div className="d-flex flex-wrap gap-2 mt-3">
							{product.images.map((thumb, index) => (
								<button
									key={thumb.public_id}
									type="button"
									onClick={() => setSelectedImage(index)}
									aria-label={`Ver imagen ${index + 1} de ${product.images.length}`}
									aria-pressed={index === selectedImage}
									className={`p-0 border rounded overflow-hidden bg-body-tertiary ${
										index === selectedImage ? "border-primary border-2" : ""
									}`}
									style={{ width: 72, height: 72 }}
								>
									<img src={thumb.url} alt="" className="w-100 h-100" style={{ objectFit: "cover" }} />
								</button>
							))}
						</div>
					)}
				</Col>

				<Col xs={12} md={6}>
					{category && (
						<p className="text-uppercase fw-semibold text-body-secondary small mb-2">{category}</p>
					)}
					<h1 className="h2 mb-3">{product.name}</h1>
					<p className="display-6 fw-bold mb-3">{formatPrice(product.price, product.currency)}</p>

					<div className="mb-4">
						{!inStock ? (
							<Badge bg="secondary" className="fs-6">
								Sin stock
							</Badge>
						) : product.stock <= LOW_STOCK ? (
							<Badge bg="warning" text="dark" className="fs-6">
								Últimas unidades ({product.stock})
							</Badge>
						) : (
							<Badge bg="success" className="fs-6">
								En stock ({product.stock})
							</Badge>
						)}
					</div>

					<p className="mb-4" style={{ whiteSpace: "pre-line" }}>
						{product.description}
					</p>

					<Form.Label htmlFor="product-quantity" className="fw-semibold">
						Cantidad
					</Form.Label>
					<Row className="g-3 align-items-start">
						<Col xs={12} sm={5}>
							<InputGroup>
								<Button
									variant="outline-primary"
									aria-label="Restar uno"
									disabled={!inStock || quantity <= 1}
									onClick={() => setClampedQuantity(quantity - 1)}
								>
									−
								</Button>
								<Form.Control
									id="product-quantity"
									type="number"
									inputMode="numeric"
									min={1}
									max={Math.max(product.stock, 1)}
									value={inStock ? quantity : 0}
									disabled={!inStock}
									onChange={(event) => setClampedQuantity(Number(event.target.value))}
									className="text-center input-no-spinners"
								/>
								<Button
									variant="outline-primary"
									aria-label="Sumar uno"
									disabled={!inStock || quantity >= product.stock}
									onClick={() => setClampedQuantity(quantity + 1)}
								>
									+
								</Button>
							</InputGroup>
						</Col>
						<Col xs={12} sm={7}>
							{/* TODO (26 - feat/cart): enable and add `quantity` to the Cart Store. */}
							<Button variant="primary" size="lg" className="w-100" disabled>
								{inStock ? "Agregar al carrito" : "Sin stock"}
							</Button>
							{inStock && (
								<p className="small text-body-secondary mt-2 mb-0">
									El carrito estará disponible pronto.
								</p>
							)}
						</Col>
					</Row>
				</Col>
			</Row>
		</Container>
	);
}
