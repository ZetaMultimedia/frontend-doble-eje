import { useState } from "react";
import { Alert, Badge, Button, Carousel, Col, Container, Form, InputGroup, Row, Spinner } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "@/api/errors";
import { useProduct } from "@/api/hooks/useProducts";
import type { Product } from "@/api/types";
import logo from "@/assets/brand/logo-dark.svg";
import { PATHS } from "@/router/paths";
import { selectProductQuantity, useCartStore } from "@/store/cart.store";

const LOW_STOCK = 5;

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
	const { data: product, error, isPending, isError, refetch, isRefetching } = useProduct(id);

	// Spinner on the first load and while retrying after an error.
	if (isPending || (isError && isRefetching)) {
		return (
			<Container className="py-5 d-flex justify-content-center">
				<Spinner animation="border" role="status">
					<span className="visually-hidden">Cargando producto…</span>
				</Spinner>
			</Container>
		);
	}

	// 400 = malformed id, 404 = missing or inactive: both read as "not found".
	if (isError && error instanceof ApiError && (error.status === 404 || error.status === 400)) {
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

	if (isError || !product) {
		return (
			<Container className="py-5">
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">No pudimos cargar el producto. Probá de nuevo en un momento.</span>
					<Button variant="outline-primary" onClick={() => void refetch()}>
						Reintentar
					</Button>
				</Alert>
			</Container>
		);
	}

	// key: a different product starts with the first image and quantity 1.
	return <ProductDetail key={product._id} product={product} />;
}

function ProductDetail({ product }: { product: Product }) {
	const [selectedImage, setSelectedImage] = useState(0);
	const [quantity, setQuantity] = useState(1);
	const [added, setAdded] = useState<number | null>(null);
	const addProduct = useCartStore((state) => state.addProduct);
	const inCart = useCartStore(selectProductQuantity(product._id));
	const category = categoryName(product.category_id);
	const inStock = product.stock > 0;
	// Units that can still be added without going over the stock.
	const available = Math.max(product.stock - inCart, 0);

	const setClampedQuantity = (value: number) => {
		if (Number.isNaN(value)) return;
		setQuantity(Math.min(Math.max(Math.trunc(value), 1), Math.max(available, 1)));
	};

	const addToCart = () => {
		const count = addProduct(product._id, Math.min(quantity, available), {
			price: product.price,
			currency: product.currency,
			stock: product.stock,
		});
		setAdded(count);
		setQuantity(1);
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
					{product.images.length > 0 ? (
						<Carousel
							activeIndex={selectedImage}
							onSelect={(index) => setSelectedImage(index ?? 0)}
							interval={null}
							indicators={product.images.length > 1}
							className="bg-body-tertiary border rounded overflow-hidden"
							aria-label={`Imágenes de ${product.name}`}
						>
							{product.images.map((item, index) => (
								<Carousel.Item key={item.public_id}>
									<div className="ratio ratio-1x1">
										<img
											src={item.url}
											alt={`${product.name}, imagen ${index + 1} de ${product.images.length}`}
											className="w-100 h-100"
											style={{ objectFit: "contain" }}
										/>
									</div>
								</Carousel.Item>
							))}
						</Carousel>
					) : (
						<div className="ratio ratio-1x1 bg-body-tertiary border rounded overflow-hidden">
							<div className="d-flex flex-column align-items-center justify-content-center text-body-secondary">
								<img src={logo} alt="" width={96} height={112} className="opacity-50 mb-2" />
								<span className="small">Sin imagen</span>
							</div>
						</div>
					)}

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
									disabled={available === 0 || quantity <= 1}
									onClick={() => setClampedQuantity(quantity - 1)}
								>
									−
								</Button>
								<Form.Control
									id="product-quantity"
									type="number"
									inputMode="numeric"
									min={1}
									max={Math.max(available, 1)}
									value={available > 0 ? quantity : 0}
									disabled={available === 0}
									onChange={(event) => setClampedQuantity(Number(event.target.value))}
									className="text-center input-no-spinners"
								/>
								<Button
									variant="outline-primary"
									aria-label="Sumar uno"
									disabled={available === 0 || quantity >= available}
									onClick={() => setClampedQuantity(quantity + 1)}
								>
									+
								</Button>
							</InputGroup>
						</Col>
						<Col xs={12} sm={7}>
							<Button
								variant="primary"
								size="lg"
								className="w-100"
								disabled={available === 0}
								onClick={addToCart}
							>
								{!inStock ? "Sin stock" : available === 0 ? "Ya tenés todo el stock" : "Agregar al carrito"}
							</Button>
							{inCart > 0 && (
								<p className="small text-body-secondary mt-2 mb-0">
									Tenés {inCart} en el carrito. <Link to={PATHS.cart}>Ver carrito</Link>
								</p>
							)}
							{added !== null && (
								<Alert
									variant={added > 0 ? "success" : "warning"}
									className="mt-2 mb-0 py-2 small"
									role="status"
									onClose={() => setAdded(null)}
									dismissible
								>
									{added > 0
										? `Agregaste ${added} ${added === 1 ? "unidad" : "unidades"} al carrito.`
										: "Ya tenés en el carrito todo el stock disponible."}
								</Alert>
							)}
						</Col>
					</Row>
				</Col>
			</Row>
		</Container>
	);
}
