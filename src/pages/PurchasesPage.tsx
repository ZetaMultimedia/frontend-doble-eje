import { useEffect, useRef, useState } from "react";
import { Alert, Button, Container, Spinner } from "react-bootstrap";
import { Link, useSearchParams } from "react-router-dom";
import { useMyOrders } from "@/api/hooks/useOrders";
import { PATHS } from "@/router/paths";
import { PurchaseDetail } from "./purchases/PurchaseDetail";
import { PurchaseList } from "./purchases/PurchaseList";
import "./purchases/PurchasesPage.css";

export function PurchasesPage() {
	const orders = useMyOrders();
	// ?pedido=<id> opens that order (the checkout links here after a purchase).
	const [searchParams] = useSearchParams();
	const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => searchParams.get("pedido"));
	const detailRef = useRef<HTMLDivElement | null>(null);

	const activeSelectedId =
		selectedOrderId && orders.data && !orders.data.some((order) => order._id === selectedOrderId)
			? null
			: selectedOrderId;

	useEffect(() => {
		if (!activeSelectedId) return;
		detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
	}, [activeSelectedId]);

	return (
		<Container className="py-4 py-md-5 purchases-page">
			<header className="purchases-page__header mb-4">
				<p className="purchases-page__eyebrow text-uppercase small fw-semibold mb-2">Mi cuenta</p>
				<h1 className="purchases-page__title h2 mb-2">Mis compras</h1>
				<p className="purchases-page__lead text-body-secondary mb-0">
					Revisá el estado y el detalle de tus pedidos realizados en Doble Eje.
				</p>
			</header>

			{orders.isPending && (
				<div className="d-flex justify-content-center py-5" aria-live="polite">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">Cargando compras…</span>
					</Spinner>
				</div>
			)}

			{orders.isError && (
				<Alert variant="danger" className="d-flex flex-column flex-sm-row align-items-sm-center gap-3">
					<div className="me-sm-auto">
						<p className="fw-semibold mb-1">No pudimos cargar tus compras.</p>
						<p className="mb-0 small">{orders.error.message}</p>
					</div>
					<Button variant="outline-danger" onClick={() => void orders.refetch()}>
						Reintentar
					</Button>
				</Alert>
			)}

			{!orders.isPending && !orders.isError && orders.data.length === 0 && (
				<div className="purchases-empty text-center rounded py-5 px-3">
					<div className="purchases-empty__icon" aria-hidden="true">!</div>
					<h2 className="h5">Todavía no tenés compras</h2>
					<p className="text-body-secondary mb-4">
						Cuando realices un pedido, vas a poder seguir su estado desde acá.
					</p>
					<Link to={PATHS.catalog} className="btn btn-primary">
						Ir al catálogo
					</Link>
				</div>
			)}

			{!orders.isPending && !orders.isError && orders.data.length > 0 && (
				<>
					<div className="d-flex justify-content-end mb-3">
						<Button
							variant="outline-secondary"
							size="sm"
							onClick={() => void orders.refetch()}
							disabled={orders.isFetching}
						>
							{orders.isFetching ? "Actualizando…" : "Actualizar listado"}
						</Button>
					</div>
					<PurchaseList
						orders={orders.data}
						selectedOrderId={activeSelectedId}
						onViewDetail={(orderId) =>
							setSelectedOrderId((current) => (current === orderId ? null : orderId))
						}
					/>
					{activeSelectedId && (
						<div className="mt-4" ref={detailRef}>
							<PurchaseDetail
								orderId={activeSelectedId}
								onClose={() => setSelectedOrderId(null)}
							/>
						</div>
					)}
				</>
			)}
		</Container>
	);
}
