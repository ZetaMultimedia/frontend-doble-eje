import { useState } from "react";
import { Badge, Button, Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import type { Product } from "@/api/types";
import { productDetailPath } from "@/router/paths";
import { useCartStore } from "@/store/cart.store";
import { formatPrice, productCategoryName } from "@/utils/format";

interface ProductCardProps {
	product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
	const addProduct = useCartStore((state) => state.addProduct);
	const [added, setAdded] = useState(false);
	const image = product.images[0];
	const category = productCategoryName(product);

	return (
		<Card className="catalog-product-card h-100 border-0 shadow-sm">
			<Link
				to={productDetailPath(product._id)}
				className="catalog-product-card__link text-decoration-none text-reset"
				aria-label={`Ver ${product.name}`}
			>
				<div className="catalog-product-card__image-wrap">
					{image ? (
						<img
							src={image.url}
							alt={product.name}
							className="catalog-product-card__image"
							loading="lazy"
						/>
					) : (
						<div
							className="catalog-product-card__image-empty"
							role="img"
							aria-label="Sin imagen disponible"
						>
							<span aria-hidden="true">DE</span>
						</div>
					)}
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
			<Card.Footer className="border-0 bg-transparent px-3 pb-3 pt-0 px-lg-4 pb-lg-4">
				<Button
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
				</Button>
			</Card.Footer>
		</Card>
	);
}
