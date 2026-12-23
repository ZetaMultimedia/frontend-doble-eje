import { useState } from "react";
import { Container, Tab, Tabs, Toast, ToastContainer } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { PATHS } from "@/router/paths";
import { CategoriesTab } from "./catalog/CategoriesTab";
import { ProductsTab } from "./catalog/ProductsTab";

// Admin and Master Admin only (ProtectedRoute). The backend checks the role
// again on every change.
// TODO (27 - endpoint/compatibility): product compatibilities for kits.
export function AdminCatalogPage() {
	const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
	const navigate = useNavigate();
	const showNotice = (message: string) => setNotice({ id: Date.now(), message });
	const applyCoupon = (params: { productId?: string; categoryId?: string }) => {
		const query = new URLSearchParams(params.productId ? { aplicar: "producto" } : { nuevo: "1" });
		if (params.productId) query.set("producto", params.productId);
		if (params.categoryId) query.set("categoria", params.categoryId);
		navigate(`${PATHS.adminPromotions}?${query.toString()}`);
	};

	return (
		<Container className="py-4 py-md-5">
			<nav aria-label="Ruta de navegación" className="small mb-2">
				<Link to={PATHS.admin}>Administración</Link>
				<span className="text-body-secondary"> / Catálogo</span>
			</nav>
			<h1 className="h2 mb-4">Administrar catálogo</h1>

			<Tabs defaultActiveKey="products" id="admin-catalog-tabs" className="mb-4" mountOnEnter>
				<Tab eventKey="products" title="Productos">
					<ProductsTab onNotice={showNotice} onApplyCoupon={(productId) => applyCoupon({ productId })} />
				</Tab>
				<Tab eventKey="categories" title="Categorías">
					<CategoriesTab onNotice={showNotice} onApplyCoupon={(categoryId) => applyCoupon({ categoryId })} />
				</Tab>
			</Tabs>

			<ToastContainer position="bottom-end" className="p-3 position-fixed">
				<Toast
					key={notice?.id}
					show={Boolean(notice)}
					onClose={() => setNotice(null)}
					delay={4000}
					autohide
					bg="dark"
				>
					<Toast.Body className="text-white" role="status">
						{notice?.message}
					</Toast.Body>
				</Toast>
			</ToastContainer>
		</Container>
	);
}
