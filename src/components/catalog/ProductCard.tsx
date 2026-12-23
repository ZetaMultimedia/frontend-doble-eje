import { useState } from "react";
import { Badge, Button, Card, Form, InputGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import type { Product } from "@/api/types";
import { productDetailPath } from "@/router/paths";
import { selectProductQuantity, useCartStore } from "@/store/cart.store";
import { useFavoritesStore } from "@/store/favorites.store";
import { formatPrice, productCategoryName } from "@/utils/format";

const GENERIC_PRODUCT_BACKDROP =
	"https://res.cloudinary.com/huji9o7c/image/upload/v1797998471/Generic_Backdrop.png";

interface ProductCardProps {
	product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
	const addProduct = useCartStore((state) => state.addProduct);
	const quantity = useCartStore(selectProductQuantity(product._id));
	const setQuantity = useCartStore((state) => state.setQuantity);
	const toggleFavorite = useFavoritesStore((state) => state.toggle);
	const isFavorite = useFavoritesStore((state) => state.productIds.includes(product._id));
	const [added, setAdded] = useState(false);
	const imageUrl = product.images[0]?.url || GENERIC_PRODUCT_BACKDROP;
	const category = productCategoryName(product);

	return (
		<Card className="catalog-product-card h-100 border-0 shadow-sm">
			<Link
				to={productDetailPath(product._id)}
				className="catalog-product-card__link text-decoration-none text-reset"
				aria-label={`Ver ${product.name}`}
			>
				<div className="catalog-product-card__image-wrap">
					<img
						src={imageUrl}
						alt={product.name}
						className="catalog-product-card__image"
						loading="lazy"
					/>
					{product.stock <= 0 && (
						<Badge bg="secondary" className="catalog-product-card__stock">
							Sin stock
						</Badge>
					)}
				</div>
				<Card.Body className="d-flex flex-column p-3 p-lg-4">
					{category && (
						<span className="catalog-product-card__category text-uppercase mb-2">{category}</span>
					)}
					<Card.Title as="h2" className="catalog-product-card__title h5 mb-3">
						{product.name}
					</Card.Title>
					<div className="mt-auto">
						<p className="catalog-product-card__price mb-0">
							{formatPrice(product.price, product.currency)}
						</p>
						<span className="catalog-product-card__more small">
							Ver producto <span aria-hidden="true">↗</span>
						</span>
					</div>
				</Card.Body>
			</Link>
			<button
				type="button"
				className={`catalog-product-card__favorite${isFavorite ? " is-active" : ""}`}
				aria-label={isFavorite ? `Quitar ${product.name} de favoritos` : `Agregar ${product.name} a favoritos`}
				aria-pressed={isFavorite}
				onClick={() => toggleFavorite(product._id)}
			>
				♥
			</button>
			<Card.Footer className="border-0 bg-transparent px-3 pb-3 pt-0 px-lg-4 pb-lg-4">
				{quantity > 0 ? (
					<InputGroup>
						<Button variant="outline-secondary" onClick={() => setQuantity(product._id, quantity - 1)} aria-label={`Restar uno de ${product.name}`}>−</Button>
						<Form.Control className="text-center" value={quantity} readOnly aria-label={`Cantidad de ${product.name}`} />
						<Button variant="outline-secondary" disabled={quantity >= product.stock} onClick={() => addProduct(product._id, 1, { stock: product.stock })} aria-label={`Sumar uno de ${product.name}`}>+</Button>
					</InputGroup>
				) : <Button
					variant={added ? "outline-success" : "primary"}
					className="w-100"
					disabled={product.stock <= 0}
					onClick={() => {
						const count = addProduct(product._id, 1, {
							price: product.price,
							currency: product.currency,
							stock: product.stock,
						});
						if (count > 0) setAdded(true);
					}}
					aria-live="polite"
				>
					{product.stock <= 0 ? "Sin stock" : added ? "Agregado al carrito" : "Agregar al carrito"}
				</Button>}
			</Card.Footer>
		</Card>
	);
}
