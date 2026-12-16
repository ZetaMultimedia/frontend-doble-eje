import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Alert, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/errors";
import { useCategories } from "@/api/hooks/useCategories";
import { useProducts } from "@/api/hooks/useProducts";
import { useCreateCoupon, useUpdateCoupon } from "@/api/hooks/useCoupons";
import type { Coupon, CouponInput } from "@/api/services/coupons.service";
import { endOfDayIso, parentIdOf, startOfDayIso, toDateInput } from "./couponUtils";

// El formulario trabaja con strings (inputs HTML) y se convierte al enviar.
const schema = z
	.object({
		name: z
			.string()
			.trim()
			.min(3, "El código debe tener al menos 3 caracteres")
			.regex(/^[A-Za-z0-9_-]+$/, "Solo letras, números, guiones y guion bajo"),
		description: z.string().trim().max(200, "Máximo 200 caracteres"),
		discountType: z.enum(["percentage", "fixed"]),
		value: z.string().min(1, "Ingresá el valor del descuento"),
		startsAt: z.string(),
		expiration: z.string().min(1, "Ingresá la fecha de vencimiento"),
		uses: z.string(),
		minAmount: z.string(),
		userId: z.string().trim(),
		active: z.boolean(),
		productIds: z.array(z.string()),
		categoryIds: z.array(z.string()),
		subcategoryIds: z.array(z.string()),
		appliesTo: z.enum(["components", "kit"]),
	})
	.superRefine((data, ctx) => {
		const value = Number(data.value);
		if (!Number.isFinite(value) || value <= 0) {
			ctx.addIssue({ code: "custom", path: ["value"], message: "Debe ser mayor a 0" });
		} else if (data.discountType === "percentage" && value > 100) {
			ctx.addIssue({ code: "custom", path: ["value"], message: "El porcentaje no puede superar 100" });
		}
		if (data.uses && !(Number.isInteger(Number(data.uses)) && Number(data.uses) >= 1)) {
			ctx.addIssue({ code: "custom", path: ["uses"], message: "Ingresá un entero mayor o igual a 1" });
		}
		if (data.minAmount && !(Number(data.minAmount) >= 0)) {
			ctx.addIssue({ code: "custom", path: ["minAmount"], message: "No puede ser negativo" });
		}
		if (data.startsAt && data.expiration && data.startsAt > data.expiration) {
			ctx.addIssue({ code: "custom", path: ["expiration"], message: "Debe ser posterior al inicio" });
		}
	});

type FormValues = z.infer<typeof schema>;

export interface CouponPrefill {
	userId?: string;
	productId?: string;
	categoryId?: string;
}

interface Props {
	show: boolean;
	coupon?: Coupon | null;
	prefill?: CouponPrefill;
	onClose: () => void;
	onSaved: (message: string) => void;
}

function defaults(coupon?: Coupon | null, prefill?: CouponPrefill): FormValues {
	return {
		name: coupon?.name ?? "",
		description: coupon?.description ?? "",
		discountType: coupon?.discountType ?? "percentage",
		value: coupon ? String(coupon.value) : "",
		startsAt: toDateInput(coupon?.startsAt),
		expiration: toDateInput(coupon?.expiration),
		uses: coupon ? (coupon.uses === false ? "" : String(coupon.uses)) : "1",
		minAmount: coupon?.minAmount ? String(coupon.minAmount) : "",
		userId: coupon?.userId ?? prefill?.userId ?? "",
		active: coupon?.active ?? true,
		productIds: coupon?.productIds ?? (prefill?.productId ? [prefill.productId] : []),
		categoryIds: coupon?.categoryIds ?? (prefill?.categoryId ? [prefill.categoryId] : []),
		subcategoryIds: coupon?.subcategoryIds ?? [],
		appliesTo: coupon?.appliesTo ?? "components",
	};
}

export function CouponFormModal({ show, coupon, prefill, onClose, onSaved }: Props) {
	const [serverError, setServerError] = useState<string | null>(null);
	const create = useCreateCoupon();
	const update = useUpdateCoupon();
	const categories = useCategories({ includeInactive: true });
	const products = useProducts({ limit: 50, sort: "name" });
	const pending = create.isPending || update.isPending;
	const categoryList = categories.data?.filter((c) => !parentIdOf(c)) ?? [];
	const subcategoryList = categories.data?.filter((c) => parentIdOf(c)) ?? [];

	const {
		register,
		handleSubmit,
		setError,
		control,
		formState: { errors },
	} = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults(coupon, prefill) });

	const isPercentage = useWatch({ control, name: "discountType" }) === "percentage";

	const onSubmit = (values: FormValues) => {
		setServerError(null);
		const input: CouponInput = {
			name: values.name.toUpperCase(),
			description: values.description || undefined,
			discountType: values.discountType,
			value: Number(values.value),
			startsAt: values.startsAt ? startOfDayIso(values.startsAt) : null,
			expiration: endOfDayIso(values.expiration),
			uses: values.uses ? Number(values.uses) : false,
			minAmount: values.minAmount ? Number(values.minAmount) : null,
			userId: values.userId || null,
			active: values.active,
			productIds: values.productIds,
			categoryIds: values.categoryIds,
			subcategoryIds: values.subcategoryIds,
			appliesTo: values.appliesTo,
		};
		const handlers = {
			onSuccess: () => onSaved(coupon ? `Guardaste ${input.name}.` : `Creaste ${input.name}.`),
			onError: (error: unknown) => {
				if (error instanceof ApiError) {
					// Errores por campo del backend (ej.: código duplicado).
					for (const [field, message] of Object.entries(error.fieldErrors)) {
						setError(field as keyof FormValues, { message });
					}
					setServerError(error.status === 409 ? "Ya existe una promoción con ese código." : error.message);
				} else setServerError("Algo salió mal. Probá de nuevo.");
			},
		};
		if (coupon) update.mutate({ id: coupon._id, changes: input }, handlers);
		else create.mutate(input, handlers);
	};

	const err = (field: keyof FormValues) => errors[field]?.message as string | undefined;

	return (
		<Modal show={show} onHide={pending ? undefined : onClose} size="lg" centered>
			<Form onSubmit={handleSubmit(onSubmit)} noValidate>
				<Modal.Header closeButton={!pending}>
					<Modal.Title as="h2" className="h5">
						{coupon ? "Editar promoción" : "Nueva promoción"}
					</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{serverError && (
						<Alert variant="danger" role="alert">
							{serverError}
						</Alert>
					)}
					<Row className="g-3">
						<Col md={6}>
							<Form.Group controlId="coupon-name">
								<Form.Label>Código</Form.Label>
								<Form.Control {...register("name")} isInvalid={!!errors.name} autoComplete="off" />
								<Form.Control.Feedback type="invalid">{err("name")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group controlId="coupon-description">
								<Form.Label>Descripción (opcional)</Form.Label>
								<Form.Control {...register("description")} isInvalid={!!errors.description} />
								<Form.Control.Feedback type="invalid">{err("description")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col sm={6} md={3}>
							<Form.Group controlId="coupon-type">
								<Form.Label>Tipo de descuento</Form.Label>
								<Form.Select {...register("discountType")}>
									<option value="percentage">Porcentual</option>
									<option value="fixed">Monto fijo</option>
								</Form.Select>
							</Form.Group>
						</Col>
						<Col sm={6} md={3}>
							<Form.Group controlId="coupon-value">
								<Form.Label>{isPercentage ? "Porcentaje" : "Monto ($)"}</Form.Label>
								<Form.Control type="number" step="any" {...register("value")} isInvalid={!!errors.value} />
								<Form.Control.Feedback type="invalid">{err("value")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col sm={6} md={3}>
							<Form.Group controlId="coupon-starts">
								<Form.Label>Válido desde</Form.Label>
								<Form.Control type="date" {...register("startsAt")} />
							</Form.Group>
						</Col>
						<Col sm={6} md={3}>
							<Form.Group controlId="coupon-expiration">
								<Form.Label>Válido hasta</Form.Label>
								<Form.Control type="date" {...register("expiration")} isInvalid={!!errors.expiration} />
								<Form.Control.Feedback type="invalid">{err("expiration")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col sm={6} md={4}>
							<Form.Group controlId="coupon-uses">
								<Form.Label>Límite de usos</Form.Label>
								<Form.Control type="number" min={1} placeholder="Sin límite" {...register("uses")} isInvalid={!!errors.uses} />
								<Form.Control.Feedback type="invalid">{err("uses")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col sm={6} md={4}>
							<Form.Group controlId="coupon-min">
								<Form.Label>Monto mínimo de compra ($)</Form.Label>
								<Form.Control type="number" min={0} placeholder="Sin mínimo" {...register("minAmount")} isInvalid={!!errors.minAmount} />
								<Form.Control.Feedback type="invalid">{err("minAmount")}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col md={4}>
							<Form.Group controlId="coupon-user">
								<Form.Label>Cliente específico (ID)</Form.Label>
								<Form.Control placeholder="Para todos" {...register("userId")} />
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group controlId="coupon-products">
								<Form.Label>Productos (vacío = todos)</Form.Label>
								<Form.Select multiple htmlSize={5} {...register("productIds")}>
									{products.data?.items.map((p) => (
										<option key={p._id} value={p._id}>
											{p.name}
										</option>
									))}
								</Form.Select>
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group controlId="coupon-categories">
								<Form.Label>Categorías (vacío = todas)</Form.Label>
								<Form.Select multiple htmlSize={5} {...register("categoryIds")}>
									{categoryList.map((c) => (
										<option key={c._id} value={c._id}>
											{c.name}
										</option>
									))}
								</Form.Select>
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group controlId="coupon-subcategories">
								<Form.Label>Sub-categorías (vacío = todas)</Form.Label>
								<Form.Select multiple htmlSize={4} disabled={subcategoryList.length === 0} {...register("subcategoryIds")}>
									{subcategoryList.map((c) => (
										<option key={c._id} value={c._id}>
											{c.name}
										</option>
									))}
								</Form.Select>
								{subcategoryList.length === 0 && (
									<Form.Text muted>Todavía no hay sub-categorías creadas.</Form.Text>
								)}
							</Form.Group>
						</Col>
						<Col md={6}>
							<Form.Group controlId="coupon-applies">
								<Form.Label>En un kit, el descuento aplica a</Form.Label>
								<Form.Select {...register("appliesTo")}>
									<option value="components">Solo los componentes que cumplan las condiciones</option>
									<option value="kit">El kit completo (si un componente cumple)</option>
								</Form.Select>
							</Form.Group>
						</Col>
						<Col xs={12}>
							<Form.Check type="switch" id="coupon-active" label="Activa" {...register("active")} />
						</Col>
					</Row>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={pending}>
						Cancelar
					</Button>
					<Button type="submit" disabled={pending}>
						{pending && <Spinner size="sm" className="me-2" aria-hidden="true" />}
						{coupon ? "Guardar cambios" : "Crear promoción"}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}