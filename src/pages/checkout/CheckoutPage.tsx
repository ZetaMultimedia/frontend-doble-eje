import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from "react-bootstrap";
import { useForm, useWatch } from "react-hook-form";
import { Link, Navigate } from "react-router-dom";
import { useValidateCoupon } from "@/api/hooks/useCoupons";
import { useCreateOrder } from "@/api/hooks/useOrders";
import { ApiError } from "@/api/errors";
import { queryKeys } from "@/api/queryKeys";
import type { CouponValidation } from "@/api/services/coupons.service";
import { ordersService } from "@/api/services/orders.service";
import type { NewOrderInput, Order } from "@/api/types";
import { WireInstructions } from "@/components/payment/WireInstructions";
import { useCartDetails } from "@/hooks/useCartDetails";
import { PATHS } from "@/router/paths";
import { useCartStore, type CartLine } from "@/store/cart.store";
import { formatPrice } from "@/utils/format";
import { checkoutSchema, type CheckoutValues } from "./checkout.schema";
import { buildOrderInput, findCreatedOrder, mayHaveBeenCreated, orderErrorMessage } from "./checkoutOrder";
import { OrderCreated } from "./OrderCreated";

// A coupon result is only valid for the cart it was computed with.
const cartSignature = (lines: CartLine[]) =>
	JSON.stringify(
		lines.map((line) =>
			line.type === "product"
				? [line.productId, line.quantity]
				: [line.quantity, line.components.map((part) => [part.productId, part.quantity])],
		),
	);

export function CheckoutPage() {
	const queryClient = useQueryClient();
	const cart = useCartDetails();
	const lines = useCartStore((state) => state.lines);
	const clearCart = useCartStore((state) => state.clear);
	const createOrder = useCreateOrder();
	const validateCoupon = useValidateCoupon();

	const [created, setCreated] = useState<Order | null>(null);
	const [formError, setFormError] = useState<string | null>(null);
	const [applied, setApplied] = useState<{ result: CouponValidation; signature: string } | null>(null);
	// An attempt whose answer never arrived: checked before trying again.
	const uncertain = useRef<{ input: NewOrderInput; since: number } | null>(null);
	const submitting = useRef(false);

	const {
		register: field,
		handleSubmit,
		control,
		setError,
		clearErrors,
		getValues,
		trigger,
		formState: { errors, isSubmitting },
	} = useForm<CheckoutValues>({
		resolver: zodResolver(checkoutSchema),
		mode: "onSubmit",
		reValidateMode: "onChange",
		defaultValues: { payment_method: "CASH", coupon: "", delivery_address: "" },
	});
	const paymentMethod = useWatch({ control, name: "payment_method" });
	const couponText = useWatch({ control, name: "coupon" });

	const signature = cartSignature(lines);
	const coupon = applied && applied.signature === signature ? applied.result : null;
	const couponPending = couponText.trim() !== "" && couponText.trim().toUpperCase() !== coupon?.code;

	if (created) return <OrderCreated order={created} />;
	if (lines.length === 0) return <Navigate to={PATHS.cart} replace />;

	const mixedCurrencies = cart.totals.length > 1;
	const total = cart.totals.length === 1 ? cart.totals[0] : undefined;
	const blockedReason = cart.isLoading
		? "Estamos revisando precios y stock…"
		: cart.isError
			? "No pudimos revisar precios y stock."
			: cart.hasBlockingIssues
				? "Hay productos sin stock o no disponibles. Revisalos en el carrito."
				: mixedCurrencies
					? "Tenés productos en pesos y en dólares: hacé un pedido por cada moneda."
					: null;

	const applyCoupon = async () => {
		if (!(await trigger("coupon"))) return;
		const code = getValues("coupon").trim();
		if (!code) return;
		const input = buildOrderInput(lines, "CASH");
		try {
			const result = await validateCoupon.mutateAsync({ code, cart: { items: input.items, kits: input.kits } });
			setApplied({ result, signature });
			clearErrors("coupon");
		} catch (error) {
			setApplied(null);
			const message =
				error instanceof ApiError && !error.isNetworkError
					? (error.fieldErrors.code ?? error.fieldErrors.coupon ?? error.message)
					: "No pudimos revisar el cupón. Probá de nuevo.";
			setError("coupon", { message });
		}
	};

	const finish = (order: Order) => {
		uncertain.current = null;
		clearCart();
		setCreated(order);
		window.scrollTo({ top: 0 });
	};

	// Looks for the order of an attempt that lost its answer.
	const recover = async (attempt: { input: NewOrderInput; since: number }) => {
		try {
			const mine = await queryClient.fetchQuery({
				queryKey: queryKeys.orders.mine,
				queryFn: ({ signal }) => ordersService.listMine(signal),
				staleTime: 0,
			});
			return findCreatedOrder(mine, attempt.input, attempt.since) ?? null;
		} catch {
			return undefined; // still unknown
		}
	};

	const submit = async (values: CheckoutValues) => {
		if (submitting.current) return;
		setFormError(null);
		if (couponPending) {
			setError("coupon", { message: "Aplicá el cupón o borralo para continuar." });
			return;
		}
		submitting.current = true;
		try {
			if (uncertain.current) {
				const found = await recover(uncertain.current);
				if (found) return finish(found);
				if (found === undefined) {
					setFormError("Todavía no podemos confirmar si tu pedido anterior se creó. Probá de nuevo en un momento.");
					return;
				}
				uncertain.current = null;
			}

			const input = buildOrderInput(lines, values.payment_method, coupon?.code, values.delivery_address || undefined);
			// A minute of margin for the difference between this clock and the server's.
			const attempt = { input, since: Date.now() - 60_000 };
			try {
				finish(await createOrder.mutateAsync(input));
			} catch (error) {
				if (mayHaveBeenCreated(error)) {
					const found = await recover(attempt);
					if (found) return finish(found);
					if (found === undefined) uncertain.current = attempt;
				}
				if (error instanceof ApiError && error.fieldErrors.coupon) {
					setApplied(null);
					setError("coupon", { message: error.fieldErrors.coupon });
				}
				setFormError(orderErrorMessage(error));
			}
		} finally {
			submitting.current = false;
		}
	};
	// handleSubmit runs inside the event, not while rendering.
	const onSubmit = (event: FormEvent<HTMLFormElement>) => void handleSubmit(submit)(event);

	const busy = isSubmitting || createOrder.isPending;

	return (
		<Container className="py-4 py-md-5">
			<div className="d-flex flex-wrap align-items-baseline gap-3 mb-4">
				<h1 className="h2 mb-0 me-auto">Finalizar compra</h1>
				<Link to={PATHS.cart}>← Volver al carrito</Link>
			</div>

			<Form noValidate onSubmit={onSubmit}>
				<Row className="g-4">
					<Col xs={12} lg={7}>
						<Card className="border-0 shadow-sm mb-4">
							<Card.Body className="p-4">
								<h2 className="h5 mb-3">Tu pedido</h2>
								<ul className="list-unstyled d-grid gap-2 mb-0" aria-label="Productos del pedido">
									{cart.lines.map((detail) => {
										const line = detail.line;
										const name =
											line.type === "kit" ? line.name : (detail.product?.name ?? "Producto no disponible");
										return (
											<li key={line.id} className="d-flex gap-3">
												<span className="me-auto">
													{line.type === "kit" && (
														<Badge bg="secondary" className="me-2">
															Kit
														</Badge>
													)}
													{line.quantity} × {name}
													{line.type === "kit" && (
														<span className="d-block small text-body-secondary">
															{detail.components
																.map((part) => `${part.quantity} × ${part.product?.name ?? "Producto"}`)
																.join(", ")}
														</span>
													)}
												</span>
												<span className="fw-semibold text-nowrap">
													{detail.subtotal !== undefined && detail.currency
														? formatPrice(detail.subtotal, detail.currency)
														: "—"}
												</span>
											</li>
										);
									})}
								</ul>
							</Card.Body>
						</Card>

						<Card className="border-0 shadow-sm mb-4">
							<Card.Body className="p-4">
								<h2 className="h5 mb-2">Entrega</h2>
								<Form.Group controlId="checkout-address">
									<Form.Label>Dirección de entrega</Form.Label>
									<Form.Control
										placeholder="Calle, número, piso o depto., barrio"
										autoComplete="street-address"
										maxLength={500}
										isInvalid={Boolean(errors.delivery_address)}
										{...field("delivery_address")}
									/>
									<Form.Control.Feedback type="invalid">{errors.delivery_address?.message}</Form.Control.Feedback>
									<Form.Text>
										Opcional. Te contactamos para confirmar el día de entrega según tu zona.
									</Form.Text>
								</Form.Group>
							</Card.Body>
						</Card>

						<Card className="border-0 shadow-sm">
							<Card.Body className="p-4">
								<fieldset>
									<legend className="h5 mb-3">¿Cómo vas a pagar?</legend>
									<Form.Check
										type="radio"
										id="payment-cash"
										value="CASH"
										className="mb-2"
										label={
											<>
												<span className="fw-semibold">Efectivo</span>
												<span className="d-block small text-body-secondary">
													Pagás al recibir o retirar el pedido. No necesitás comprobante.
												</span>
											</>
										}
										{...field("payment_method")}
									/>
									<Form.Check
										type="radio"
										id="payment-wire"
										value="DIRECT_WIRE"
										label={
											<>
												<span className="fw-semibold">Transferencia</span>
												<span className="d-block small text-body-secondary">
													Transferís a nuestra cuenta y, si querés, subís el comprobante.
												</span>
											</>
										}
										{...field("payment_method")}
									/>
									{errors.payment_method && (
										<div className="text-danger small mt-1">{errors.payment_method.message}</div>
									)}
								</fieldset>
								{paymentMethod === "DIRECT_WIRE" && (
									<div className="mt-3">
										<WireInstructions />
									</div>
								)}
							</Card.Body>
						</Card>
					</Col>

					<Col xs={12} lg={5}>
						<Card className="border-0 shadow-sm position-sticky" style={{ top: "1rem" }}>
							<Card.Body className="p-4">
								<h2 className="h5 mb-3">Resumen</h2>

								<Form.Group controlId="checkout-coupon" className="mb-3">
									<Form.Label>Cupón de descuento</Form.Label>
									<InputGroup hasValidation>
										<Form.Control
											placeholder="Código"
											autoComplete="off"
											isInvalid={Boolean(errors.coupon)}
											isValid={Boolean(coupon) && !couponPending}
											{...field("coupon")}
										/>
										<Button
											variant="outline-primary"
											onClick={() => void applyCoupon()}
											disabled={validateCoupon.isPending || !couponText.trim() || !cart.canCheckout}
										>
											{validateCoupon.isPending ? <Spinner size="sm" aria-label="Revisando cupón" /> : "Aplicar"}
										</Button>
										<Form.Control.Feedback type="invalid">{errors.coupon?.message}</Form.Control.Feedback>
										{coupon && !couponPending && (
											<Form.Control.Feedback type="valid">Cupón {coupon.code} aplicado.</Form.Control.Feedback>
										)}
									</InputGroup>
								</Form.Group>

								{cart.isLoading && cart.totals.length === 0 ? (
									<div className="d-flex align-items-center gap-2 text-body-secondary mb-3">
										<Spinner size="sm" aria-hidden="true" /> Calculando…
									</div>
								) : (
									total && (
										<dl className="mb-3">
											<div className="d-flex justify-content-between">
												<dt className="fw-normal">Subtotal</dt>
												<dd className="mb-1">{formatPrice(total.subtotal, total.currency)}</dd>
											</div>
											{coupon && (
												<div className="d-flex justify-content-between text-success">
													<dt className="fw-normal">Descuento ({coupon.code})</dt>
													<dd className="mb-1" data-testid="checkout-discount">
														− {formatPrice(coupon.discount, total.currency)}
													</dd>
												</div>
											)}
											<div className="d-flex justify-content-between fs-5 fw-bold border-top pt-2">
												<dt>Total</dt>
												<dd className="mb-0" data-testid="checkout-total">
													{formatPrice(coupon ? coupon.total : total.total, total.currency)}
												</dd>
											</div>
										</dl>
									)
								)}

								<p className="small text-body-secondary">
									Precios, stock y descuento se confirman al crear el pedido.
								</p>

								{formError && (
									<Alert variant="danger" className="small" role="alert">
										{formError}
									</Alert>
								)}

								<Button
									type="submit"
									variant="primary"
									size="lg"
									className="w-100"
									disabled={busy || !cart.canCheckout || mixedCurrencies}
									aria-describedby={blockedReason ? "checkout-blocked" : undefined}
								>
									{busy ? (
										<>
											<Spinner size="sm" aria-hidden="true" className="me-2" />
											Creando pedido…
										</>
									) : (
										"Confirmar pedido"
									)}
								</Button>
								{blockedReason && (
									<p id="checkout-blocked" className="small text-danger mt-2 mb-0" role="status">
										{blockedReason}{" "}
										{(cart.hasBlockingIssues || mixedCurrencies) && <Link to={PATHS.cart}>Ir al carrito</Link>}
									</p>
								)}
							</Card.Body>
						</Card>
					</Col>
				</Row>
			</Form>
		</Container>
	);
}
