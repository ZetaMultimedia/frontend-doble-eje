import { useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import logo from "@/assets/brand/logo-dark.svg";
import { isBlocking, useCartDetails, type CartIssue, type CartLineDetail } from "@/hooks/useCartDetails";
import { ConfirmModal } from "@/pages/admin/catalog/ConfirmModal";
import { PATHS, productDetailPath } from "@/router/paths";
import { useCartStore } from "@/store/cart.store";
import { formatPrice } from "@/utils/format";
import { useValidateCoupon } from "@/api/hooks/useCoupons";
import type { CouponValidation } from "@/api/services/coupons.service";

export function CartPage() {
	const navigate = useNavigate();
	const cart = useCartDetails();
	const clear = useCartStore((state) => state.clear);
	const rawLines = useCartStore((state) => state.lines);
	const setCoupon = useCartStore((state) => state.setCoupon);
	const savedCoupon = useCartStore((state) => state.coupon ?? "");
	const [confirmClear, setConfirmClear] = useState(false);
	const [couponCode, setCouponCode] = useState(savedCoupon);
	const [coupon, setCouponResult] = useState<CouponValidation | null>(null);
	const validateCoupon = useValidateCoupon();
	const applyCoupon = async () => {
		const code = couponCode.trim();
		if (!code) return;
		try {
			const result = await validateCoupon.mutateAsync({
				code,
				cart: {
					items: rawLines.filter((line) => line.type === "product").map((line) => ({ product_id: line.productId, quantity: line.quantity })),
					kits: rawLines.filter((line) => line.type === "kit").map((line) => ({
						quantity: line.quantity,
						components: line.components.map((part) => ({ product_id: part.productId, quantity: part.quantity })),
					})),
				},
			});
			setCouponResult(result);
			setCoupon(result.code);
		} catch {
			setCouponResult(null);
		}
	};

	if (cart.lines.length === 0) {
		return (
			<Container className="py-5 text-center">
				<h1 className="h2 mb-3">Tu carrito está vacío</h1>
				<p className="text-body-secondary mb-4">Sumá herramientas desde el catálogo y volvé cuando quieras.</p>
				<Link to={PATHS.catalog} className="btn btn-primary btn-lg">
					Ir al catálogo
				</Link>
			</Container>
		);
	}

	const blockedReason = cart.isLoading
		? "Estamos revisando precios y stock…"
		: cart.isError
			? "No pudimos revisar precios y stock."
			: cart.hasBlockingIssues
				? "Resolvé los avisos marcados en rojo para continuar."
				: null;

	return (
		<Container className="py-4 py-md-5">
			<div className="d-flex flex-wrap align-items-baseline gap-3 mb-4">
				<h1 className="h2 mb-0 me-auto">Mi carrito</h1>
				<Button variant="link" className="text-danger p-0" onClick={() => setConfirmClear(true)}>
					Vaciar carrito
				</Button>
			</div>

			{cart.isError && (
				<Alert variant="danger" className="d-flex flex-wrap align-items-center gap-3">
					<span className="me-auto">No pudimos actualizar los precios. Revisá tu conexión.</span>
					<Button variant="outline-primary" onClick={cart.retry}>
						Reintentar
					</Button>
				</Alert>
			)}

			<Row className="g-4">
				<Col xs={12} lg={8}>
					<ul className="list-unstyled d-grid gap-3 mb-0" aria-label="Productos del carrito">
						{cart.lines.map((detail) => (
							<li key={detail.line.id}>
								<CartLineCard detail={detail} />
							</li>
						))}
					</ul>
					<Link to={PATHS.catalog} className="d-inline-block mt-4">
						← Seguir comprando
					</Link>
				</Col>

				<Col xs={12} lg={4}>
					<Card className="border-0 shadow-sm position-sticky" style={{ top: "1rem" }}>
						<Card.Body className="p-4">
							<h2 className="h5 mb-3">Resumen</h2>
							<Form.Group className="mb-3">
								<Form.Label>Cupón de descuento</Form.Label>
								<InputGroup>
									<Form.Control value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="Código" />
									<Button onClick={() => void applyCoupon()} disabled={!couponCode.trim() || validateCoupon.isPending}>
										{validateCoupon.isPending ? "…" : "Aplicar"}
									</Button>
								</InputGroup>
								{validateCoupon.isError && <Form.Text className="text-danger">El cupón no aplica a este carrito.</Form.Text>}
								{coupon && <Form.Text className="text-success">Cupón {coupon.code} aplicado.</Form.Text>}
							</Form.Group>
							{cart.isLoading && cart.totals.length === 0 ? (
								<div className="d-flex align-items-center gap-2 text-body-secondary">
									<Spinner size="sm" aria-hidden="true" /> Calculando…
								</div>
							) : (
								cart.totals.map((total) => (
									<dl key={total.currency} className="mb-3">
										{cart.totals.length > 1 && (
											<dt className="small text-body-secondary mb-1">En {total.currency}</dt>
										)}
										<div className="d-flex justify-content-between">
											<dt className="fw-normal">Subtotal</dt>
											<dd className="mb-1">{formatPrice(total.subtotal, total.currency)}</dd>
										</div>
										{coupon && cart.totals.length === 1 && (
											<div className="d-flex justify-content-between text-success">
												<dt className="fw-normal">Descuento</dt>
												<dd className="mb-1">− {formatPrice(coupon.discount, total.currency)}</dd>
											</div>
										)}
										<div className="d-flex justify-content-between fs-5 fw-bold border-top pt-2">
											<dt>Total</dt>
											<dd className="mb-0" data-testid={`total-${total.currency}`}>
												{formatPrice(coupon && cart.totals.length === 1 ? coupon.total : total.total, total.currency)}
											</dd>
										</div>
									</dl>
								))
							)}
							{cart.totals.length > 1 && (
								<p className="small text-body-secondary">
									Tenés productos en pesos y en dólares: se cobran por separado.
								</p>
							)}
							<p className="small text-body-secondary">
								Los precios se confirman al generar el pedido. El envío se calcula en el checkout.
							</p>
							<Button
								variant="primary"
								size="lg"
								className="w-100"
								disabled={!cart.canCheckout}
								onClick={() => navigate(PATHS.checkout)}
								aria-describedby={blockedReason ? "checkout-blocked" : undefined}
							>
								Finalizar compra
							</Button>
							{blockedReason && (
								<p id="checkout-blocked" className="small text-danger mt-2 mb-0" role="status">
									{blockedReason}
								</p>
							)}
						</Card.Body>
					</Card>
				</Col>
			</Row>

			<ConfirmModal
				show={confirmClear}
				title="Vaciar carrito"
				confirmLabel="Vaciar"
				onConfirm={() => {
					clear();
					setConfirmClear(false);
				}}
				onCancel={() => setConfirmClear(false)}
			>
				<p className="mb-0">¿Querés quitar todos los productos del carrito?</p>
			</ConfirmModal>
		</Container>
	);
}

function CartLineCard({ detail }: { detail: CartLineDetail }) {
	const { line, product, components } = detail;
	const setQuantity = useCartStore((state) => state.setQuantity);
	const removeLine = useCartStore((state) => state.removeLine);
	const acceptCurrentPrice = useCartStore((state) => state.acceptCurrentPrice);

	const isKit = line.type === "kit";
	const gone = detail.issues.some((issue) => issue.kind === "unavailable");
	const name = isKit ? line.name : (product?.name ?? (gone ? "Producto no disponible" : "Producto"));
	const image = isKit ? components.find((part) => part.product?.images[0])?.product?.images[0] : product?.images[0];
	const loading = detail.issues.length === 0 && detail.unitPrice === undefined;
	const max = detail.maxQuantity;
	const unavailable = detail.issues.some((issue) => issue.kind === "unavailable" || issue.kind === "out-of-stock");

	const change = (quantity: number) => {
		if (Number.isNaN(quantity)) return;
		setQuantity(line.id, Math.max(quantity, 1), max && max > 0 ? max : undefined);
	};

	return (
		<Card className={`border-0 shadow-sm ${unavailable ? "opacity-75" : ""}`}>
			<Card.Body className="p-3">
				<Row className="g-3 align-items-center">
					<Col xs="auto">
						<div className="rounded border bg-body-tertiary overflow-hidden" style={{ width: 88, height: 88 }}>
							{image ? (
								<img src={image.url} alt="" className="w-100 h-100" style={{ objectFit: "contain" }} />
							) : (
								<div className="w-100 h-100 d-flex align-items-center justify-content-center">
									<img src={logo} alt="" width={40} height={46} className="opacity-50" />
								</div>
							)}
						</div>
					</Col>
					<Col>
						<div className="d-flex flex-wrap align-items-start gap-2">
							<div className="me-auto">
								{isKit && (
									<Badge bg="secondary" className="me-2">
										Kit
									</Badge>
								)}
								{!isKit && product ? (
									<Link to={productDetailPath(product._id)} className="fw-semibold text-body">
										{name}
									</Link>
								) : (
									<span className="fw-semibold">{name}</span>
								)}
								{detail.unitPrice !== undefined && detail.currency && (
									<div className="small text-body-secondary">
										{formatPrice(detail.unitPrice, detail.currency)} {isKit ? "por kit" : "c/u"}
									</div>
								)}
							</div>
							<div className="text-end">
								{loading ? (
									<Spinner size="sm" aria-label="Cargando precio" />
								) : (
									detail.subtotal !== undefined &&
									detail.currency && (
										<span className="fw-bold" data-testid="line-subtotal">
											{formatPrice(detail.subtotal, detail.currency)}
										</span>
									)
								)}
							</div>
						</div>

						{isKit && (
							<ul className="small text-body-secondary mb-0 mt-1 ps-3">
								{components.map((part) => (
									<li key={part.productId}>
										{part.quantity} × {part.product?.name ?? "Producto no disponible"}
										{part.product?.category_id && typeof part.product.category_id === "object" && (
											<span> · {part.product.category_id.name}</span>
										)}
									</li>
								))}
							</ul>
						)}

						<div className="d-flex flex-wrap align-items-center gap-2 mt-2">
							<InputGroup size="sm" style={{ width: 130 }}>
								<Button
									variant="outline-secondary"
									aria-label={`Restar uno de ${name}`}
									disabled={line.quantity <= 1 || unavailable}
									onClick={() => change(line.quantity - 1)}
								>
									−
								</Button>
								<Form.Control
									type="number"
									inputMode="numeric"
									aria-label={`Cantidad de ${name}`}
									className="text-center input-no-spinners"
									value={line.quantity}
									min={1}
									max={max || undefined}
									disabled={unavailable}
									onChange={(event) => change(Number(event.target.value))}
								/>
								<Button
									variant="outline-secondary"
									aria-label={`Sumar uno de ${name}`}
									disabled={unavailable || max === undefined || line.quantity >= max}
									onClick={() => change(line.quantity + 1)}
								>
									+
								</Button>
							</InputGroup>
							<Button
								variant="link"
								size="sm"
								className="text-danger ms-auto"
								onClick={() => removeLine(line.id)}
								aria-label={`Quitar ${name} del carrito`}
							>
								Quitar
							</Button>
						</div>

						{detail.issues.map((issue) => (
							<IssueAlert
								key={issue.kind}
								issue={issue}
								onAdjust={(available) => setQuantity(line.id, available)}
								onRemove={() => removeLine(line.id)}
								onAccept={
									line.type === "product" && issue.kind === "price-changed"
										? () => acceptCurrentPrice(line.id, issue.to, issue.currency)
										: undefined
								}
							/>
						))}
					</Col>
				</Row>
			</Card.Body>
		</Card>
	);
}

function IssueAlert({
	issue,
	onAdjust,
	onRemove,
	onAccept,
}: {
	issue: CartIssue;
	onAdjust: (available: number) => void;
	onRemove: () => void;
	onAccept?: () => void;
}) {
	const variant = isBlocking(issue) ? "danger" : "info";
	let text: string;
	let action: { label: string; onClick: () => void } | null = null;

	switch (issue.kind) {
		case "unavailable":
			text = "Este producto ya no está disponible.";
			action = { label: "Quitar", onClick: onRemove };
			break;
		case "out-of-stock":
			text = "Se quedó sin stock por ahora.";
			action = { label: "Quitar", onClick: onRemove };
			break;
		case "not-enough-stock":
			text =
				issue.available > 0
					? `Solo quedan ${issue.available} disponibles.`
					: "No hay stock suficiente para esta cantidad.";
			action = issue.available > 0 ? { label: `Dejar ${issue.available}`, onClick: () => onAdjust(issue.available) } : null;
			break;
		case "mixed-currency":
			text = "Este kit mezcla productos en pesos y en dólares. Armalo de nuevo.";
			action = { label: "Quitar", onClick: onRemove };
			break;
		case "invalid-kit":
			text = issue.message ?? "Las reglas o la compatibilidad del kit cambiaron. Revisalo y armalo nuevamente.";
			action = { label: "Quitar", onClick: onRemove };
			break;
		case "price-changed":
			text = `El precio cambió: antes ${formatPrice(issue.from, issue.currency)}, ahora ${formatPrice(issue.to, issue.currency)}.`;
			action = onAccept ? { label: "Entendido", onClick: onAccept } : null;
			break;
	}

	return (
		<Alert variant={variant} className="d-flex flex-wrap align-items-center gap-2 py-2 px-3 mt-2 mb-0 small">
			<span className="me-auto">{text}</span>
			{action && (
				<Button size="sm" variant={variant === "danger" ? "outline-danger" : "outline-primary"} onClick={action.onClick}>
					{action.label}
				</Button>
			)}
		</Alert>
	);
}
