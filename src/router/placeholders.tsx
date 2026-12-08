import { Container } from "react-bootstrap";

// Temporary pages so every route works today. Each card replaces its
// placeholder by creating the real page and changing ONE import in
// src/router/index.tsx. Delete the entry here when it is no longer used.
function Placeholder({ title, card }: { title: string; card: string }) {
	return (
		<Container className="py-5">
			<h1>{title}</h1>
			<p className="text-body-secondary">Pendiente: tarjeta {card}.</p>
		</Container>
	);
}

export const HomePage = () => <Placeholder title="Inicio" card="12 - Page/Home" />;
export const CatalogPage = () => (
	<Placeholder title="Catálogo" card="17 - Page/Catalog" />
);
export const ProductDetailPage = () => (
	<Placeholder title="Detalle de producto" card="18 - Page/ProductDetail" />
);
export const AboutPage = () => <Placeholder title="Nosotros" card="13 - Page/About" />;
export const ContactPage = () => (
	<Placeholder title="Contacto" card="19 - Page/Contact" />
);
export const LoginPage = () => <Placeholder title="Iniciar sesión" card="14 - Page/Login" />;
export const RegisterPage = () => (
	<Placeholder title="Registro" card="15 - Page/Register" />
);
export const PurchasesPage = () => (
	<Placeholder title="Mis compras" card="historial de compras" />
);
export const CheckoutPage = () => <Placeholder title="Checkout" card="checkout" />;
export const AdminPage = () => <Placeholder title="Administración" card="20 - Page/Admin" />;
export const AdminCatalogPage = () => (
	<Placeholder title="Administrar catálogo" card="22 - Panel/Catalog" />
);
export const AdminUsersPage = () => (
	<Placeholder title="Administrar usuarios" card="21 - Panel/Users" />
);
