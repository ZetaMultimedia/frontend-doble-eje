import { useMemo } from "react";
import { Alert, Button, Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useProducts } from "@/api/hooks/useProducts";
import { ProductCard } from "@/components/catalog/ProductCard";
import { PATHS } from "@/router/paths";
import { useFavoritesStore } from "@/store/favorites.store";

export function FavoritesPage() {
	const favoriteIds = useFavoritesStore((state) => state.productIds);
	const clear = useFavoritesStore((state) => state.clear);
	const productsQuery = useProducts({ page: 1, limit: 100, sort: "newest" });
	const products = useMemo(
		() => (productsQuery.data?.items ?? []).filter((product) => favoriteIds.includes(product._id)),
		[productsQuery.data?.items, favoriteIds],
	);

	return (
		<main>
			<Container className="py-4 py-md-5">
				<div className="d-flex align-items-center gap-3 mb-4">
					<div>
						<p className="text-uppercase text-brand fw-bold small mb-1">DOBLE EJE / FAVORITOS</p>
						<h1 className="mb-0">Mis favoritos</h1>
					</div>
					{favoriteIds.length > 0 && (
						<Button className="ms-auto" variant="outline-secondary" onClick={clear}>
							Vaciar favoritos
						</Button>
					)}
				</div>
				{productsQuery.isPending ? (
					<p className="text-body-secondary">Cargando favoritos…</p>
				) : productsQuery.isError ? (
					<Alert variant="danger">No pudimos cargar tus favoritos.</Alert>
				) : products.length === 0 ? (
					<Alert variant="light" className="border">
						<p className="mb-2">Todavía no guardaste productos.</p>
						<Link className="btn btn-primary" to={PATHS.catalog}>
							Explorar catálogo
						</Link>
					</Alert>
				) : (
					<Row xs={1} sm={2} lg={4} className="g-3">
						{products.map((product) => (
							<Col key={product._id}>
								<ProductCard product={product} />
							</Col>
						))}
					</Row>
				)}
			</Container>
		</main>
	);
}
