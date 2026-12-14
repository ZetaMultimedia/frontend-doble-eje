import { Alert, Button, Card, Col, Row } from "react-bootstrap";
import { ApiError } from "@/api/errors";
import type { Product } from "@/api/types";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
	products?: Product[];
	isLoading: boolean;
	isFetching?: boolean;
	error?: unknown;
	onRetry?: () => void;
	emptyMessage?: string;
}

function getErrorMessage(error: unknown) {
	if (error instanceof ApiError && error.status === 0) {
		return "Revisá tu conexión e intentá nuevamente.";
	}
	return "No pudimos cargar los productos. Probá de nuevo en un momento.";
}

function ProductSkeleton() {
	return (
		<Col xs={12} sm={6} lg={4} xl={3}>
			<Card className="catalog-product-card catalog-product-card--skeleton h-100 border-0 shadow-sm" aria-hidden="true">
				<div className="catalog-product-card__skeleton-image placeholder-glow">
					<span className="placeholder w-100 h-100" />
				</div>
				<Card.Body className="p-3 p-lg-4">
					<span className="placeholder placeholder-sm col-5 mb-3" />
					<span className="placeholder col-10 mb-2" />
					<span className="placeholder col-7 mb-4" />
					<span className="placeholder col-5" />
				</Card.Body>
			</Card>
		</Col>
	);
}

export function ProductGrid({
	products,
	isLoading,
	isFetching = false,
	error,
	onRetry,
	emptyMessage = "No encontramos productos con esos filtros.",
}: ProductGridProps) {
	if (isLoading && !products) {
		return (
			<Row className="g-3 g-lg-4" aria-label="Cargando productos">
				{Array.from({ length: 8 }, (_, index) => (
					<ProductSkeleton key={index} />
				))}
			</Row>
		);
	}

	if (error && !products) {
		return (
			<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
				<span className="me-auto">{getErrorMessage(error)}</span>
				{onRetry && (
					<Button variant="outline-primary" onClick={onRetry}>
						Reintentar
					</Button>
				)}
			</Alert>
		);
	}

	if (!products?.length) {
		return (
			<div className="catalog-empty text-center py-5 px-3">
				<span className="catalog-empty__mark mb-3" aria-hidden="true">—</span>
				<h2 className="h4">Sin resultados</h2>
				<p className="text-body-secondary mb-0">{emptyMessage}</p>
			</div>
		);
	}

	return (
		<>
			{error && (
				<Alert variant="warning" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">No se pudo actualizar el catálogo; mostramos los últimos resultados.</span>
					{onRetry && (
						<Button variant="outline-primary" onClick={onRetry}>
							Reintentar
						</Button>
					)}
				</Alert>
			)}
			<p className="small text-body-secondary mb-3" aria-live="polite">
				{isFetching ? "Actualizando resultados…" : `${products.length} productos en esta página`}
			</p>
			<Row className={`g-3 g-lg-4${isFetching ? " opacity-75" : ""}`}>
				{products.map((product) => (
					<Col key={product._id} xs={12} sm={6} lg={4} xl={3}>
						<ProductCard product={product} />
					</Col>
				))}
			</Row>
		</>
	);
}
