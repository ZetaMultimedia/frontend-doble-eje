import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Alert, Button, Col, Form, InputGroup, Modal, Row, Spinner } from "react-bootstrap";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/errors";
import {
	useCreateProduct,
	useRemoveProductImage,
	useUpdateProduct,
	useUploadProductImage,
} from "@/api/hooks/useProducts";
import type { Category, Product, ProductInput } from "@/api/types";
import { productCategoryId, productCategoryName } from "@/utils/format";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { adminDrafts } from "@/utils/adminDrafts";
import { useAuthStore } from "@/store/auth.store";
import { PATHS } from "@/router/paths";
import { Link } from "react-router-dom";

const MAX_IMAGES = 8;

// "" -> undefined (required error), "1.500,5" style commas -> dots.
const toNumber = (value: unknown) => {
	if (typeof value !== "string") return value;
	const text = value.trim().replace(",", ".");
	return text === "" ? undefined : Number(text);
};

// Same rules as the backend (POST/PATCH /api/products).
const productSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "El nombre debe tener entre 2 y 120 caracteres")
		.max(120, "El nombre debe tener entre 2 y 120 caracteres"),
	description: z
		.string()
		.trim()
		.min(5, "La descripción debe tener entre 5 y 255 caracteres")
		.max(255, "La descripción debe tener entre 5 y 255 caracteres"),
	price: z.preprocess(
		toNumber,
		z.number({ error: "Ingresá un precio válido" }).min(0, "El precio no puede ser negativo"),
	),
	stock: z.preprocess(
		toNumber,
		z
			.number({ error: "Ingresá el stock" })
			.int("El stock debe ser un número entero")
			.min(0, "El stock no puede ser negativo"),
	),
	currency: z.enum(["ARS", "USD"]),
	category_id: z.string().min(1, "Elegí una categoría"),
	subcategory_id: z.string().nullable(),
	active: z.boolean(),
	images: z
		.array(z.object({ url: z.string(), public_id: z.string() }))
		.max(MAX_IMAGES, `Máximo ${MAX_IMAGES} imágenes`),
});

type ProductFormInput = z.input<typeof productSchema>;
type ProductFormValues = z.output<typeof productSchema>;
type FormField = keyof ProductFormValues;

const FORM_FIELDS: FormField[] = [
	"name",
	"description",
	"price",
	"stock",
	"currency",
	"category_id",
	"subcategory_id",
	"active",
	"images",
];

function isHttpsUrl(text: string) {
	try {
		return new URL(text).protocol === "https:";
	} catch {
		return false;
	}
}

// Images added by URL have no Cloudinary id yet; the backend only needs a
// non-empty public_id. TODO (07 - feat/cloudinary): upload through the backend.
function manualPublicId() {
	return `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function categoryParentId(category: Category) {
	return typeof category.parent_id === "object" && category.parent_id
		? category.parent_id._id
		: category.parent_id ?? null;
}

function defaultValues(product: Product | undefined, adminId: string): ProductFormInput {
	if (!product) {
		const draft = adminDrafts.productCreate.read<ProductFormInput>(adminId);
		return draft?.values ?? {
			name: "",
			description: "",
			price: "",
			stock: "",
			currency: "ARS",
			category_id: "",
			subcategory_id: null,
			active: true,
			images: [],
		};
	}
	return {
		name: product.name,
		description: product.description,
		price: String(product.price),
		stock: String(product.stock),
		currency: product.currency,
		category_id: productCategoryId(product),
		subcategory_id: typeof product.subcategory_id === "object" && product.subcategory_id
			? product.subcategory_id._id
			: product.subcategory_id ?? null,
		active: product.active,
		images: product.images.map(({ url, public_id }) => ({ url, public_id })),
	};
}

interface ProductFormModalProps {
	// undefined: create a new product.
	product?: Product;
	categories: Category[];
	onClose: () => void;
	onSaved: (message: string) => void;
}

// Mount it only while open (with a key per product) so it starts clean.
export function ProductFormModal({ product, categories, onClose, onSaved }: ProductFormModalProps) {
	const isEdit = Boolean(product);
	const adminId = useAuthStore((state) => state.user?.id ?? "anonymous");
	const createProduct = useCreateProduct();
	const updateProduct = useUpdateProduct();
	const uploadProductImage = useUploadProductImage();
	const removeProductImage = useRemoveProductImage();
	const [formError, setFormError] = useState<string | null>(null);
	const [newImageUrl, setNewImageUrl] = useState("");
	const [imageError, setImageError] = useState<string | null>(null);
	const [uploadingImage, setUploadingImage] = useState(false);
	const [draftRestored, setDraftRestored] = useState(
		() => !product && Boolean(adminDrafts.productCreate.read<ProductFormInput>(adminId)),
	);
	const [draftEnabled, setDraftEnabled] = useState(true);

	const {
		register: field,
		control,
		handleSubmit,
		reset,
		setValue,
		setError,
		formState: { errors, isSubmitting, dirtyFields },
	} = useForm<ProductFormInput, unknown, ProductFormValues>({
		resolver: zodResolver(productSchema),
		mode: "onTouched",
		defaultValues: defaultValues(product, adminId),
	});
	const images = useFieldArray({ control, name: "images" });
	const watchedValues = useWatch({ control });
	const draftPayload = useDebouncedValue(JSON.stringify(watchedValues), 800);

	useEffect(() => {
		if (!product && draftEnabled && draftPayload) {
			adminDrafts.productCreate.write(adminId, JSON.parse(draftPayload) as ProductFormInput);
		}
	}, [adminId, draftEnabled, draftPayload, product]);

	// Active categories, plus the product's current one if it was deactivated
	// (so editing other fields does not force a category change).
	const currentCategoryId = product ? productCategoryId(product) : "";
	const categoryOptions = categories.filter(
		(category) => !categoryParentId(category) && (category.isActive || category._id === currentCategoryId),
	);
	const currentCategoryMissing =
		currentCategoryId && !categoryOptions.some((category) => category._id === currentCategoryId);
	const selectedCategoryId = watchedValues.category_id ?? currentCategoryId;
	const subcategoryOptions = categories.filter(
		(category) => category.isActive && categoryParentId(category) === selectedCategoryId,
	);

	const addImage = () => {
		const url = newImageUrl.trim();
		if (!isHttpsUrl(url)) {
			setImageError("Pegá una URL que empiece con https://");
			return;
		}
		if (images.fields.some((image) => image.url === url)) {
			setImageError("Esa imagen ya está agregada");
			return;
		}
		images.append({ url, public_id: manualPublicId() });
		setNewImageUrl("");
		setImageError(null);
	};

	const handleImageFile = async (file: File | undefined) => {
		if (!file || !product) return;
		setImageError(null);
		if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
			setImageError("Usá una imagen JPG, PNG o WEBP.");
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			setImageError("La imagen no puede superar los 5 MB.");
			return;
		}
		if (images.fields.length >= MAX_IMAGES) {
			setImageError(`Máximo ${MAX_IMAGES} imágenes.`);
			return;
		}
		setUploadingImage(true);
		try {
			const updated = await uploadProductImage.mutateAsync({ id: product._id, file });
			images.replace(updated.images);
			setValue("images", updated.images, { shouldDirty: true });
			setImageError(null);
		} catch (error) {
			setImageError(error instanceof ApiError ? error.message : "No se pudo subir la imagen.");
		} finally {
			setUploadingImage(false);
		}
	};

	const removeManagedImage = async (index: number, publicId: string, url: string) => {
		if (!window.confirm(`¿Quitar la imagen ${index + 1}?`)) return;
		if (product && url.includes("res.cloudinary.com")) {
			try {
				const updated = await removeProductImage.mutateAsync({ id: product._id, publicId });
				images.replace(updated.images);
				setValue("images", updated.images, { shouldDirty: true });
				return;
			} catch (error) {
				setImageError(error instanceof ApiError ? error.message : "No se pudo quitar la imagen.");
				return;
			}
		}
		images.remove(index);
	};

	const onSubmit = handleSubmit(async (values) => {
		setFormError(null);
		try {
			if (product) {
				// Only the edited fields: an untouched inactive category is not
				// sent again (the backend would reject it).
				const changes: Partial<ProductInput> = {};
				for (const name of FORM_FIELDS) {
					if (dirtyFields[name]) Object.assign(changes, { [name]: values[name] });
				}
				if (Object.keys(changes).length === 0) {
					onClose();
					return;
				}
				await updateProduct.mutateAsync({ id: product._id, changes });
				onSaved(`Guardaste los cambios de "${values.name}".`);
			} else {
				await createProduct.mutateAsync(values);
				adminDrafts.productCreate.clear(adminId);
				onSaved(`Creaste el producto "${values.name}".`);
			}
		} catch (error) {
			if (!(error instanceof ApiError) || error.isNetworkError) {
				setFormError("No pudimos conectar con el servidor. Probá de nuevo en un momento.");
				return;
			}
			let shown = false;
			for (const [name, message] of Object.entries(error.fieldErrors)) {
				if ((FORM_FIELDS as string[]).includes(name)) {
					setError(name as FormField, { message });
					shown = true;
				} else if (name.startsWith("images")) {
					setImageError(message);
					shown = true;
				}
			}
			if (/categor/i.test(error.message) && error.status === 400) {
				setError("category_id", { message: error.message });
				shown = true;
			}
			if (!shown || error.status !== 400) setFormError(error.message);
		}
	});

	const title = isEdit ? "Editar producto" : "Nuevo producto";

	return (
		<Modal
			show
			onHide={isSubmitting ? undefined : onClose}
			size="lg"
			backdrop="static"
			aria-labelledby="product-form-title"
		>
			<Form noValidate onSubmit={onSubmit}>
				<Modal.Header closeButton={!isSubmitting}>
					<Modal.Title id="product-form-title" as="h2" className="h5">
						{title}
					</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{draftRestored && (
						<Alert variant="info" className="d-flex align-items-center justify-content-between gap-2">
							<span>Se restauró un borrador local de producto.</span>
							<Button
								size="sm"
								variant="outline-secondary"
								onClick={() => {
									adminDrafts.productCreate.clear(adminId);
									reset(defaultValues(product, adminId));
									setDraftRestored(false);
									setDraftEnabled(false);
								}}
							>
								Descartar borrador
							</Button>
						</Alert>
					)}
					{formError && (
						<Alert variant="danger" role="alert">
							{formError}
						</Alert>
					)}

					<Row className="g-3">
						<Col xs={12}>
							<Form.Group controlId="product-name">
								<Form.Label>Nombre</Form.Label>
								<Form.Control isInvalid={Boolean(errors.name)} {...field("name")} />
								<Form.Control.Feedback type="invalid">{errors.name?.message}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col xs={12}>
							<Form.Group controlId="product-description">
								<Form.Label>Descripción</Form.Label>
								<Form.Control
									as="textarea"
									rows={3}
									maxLength={255}
									isInvalid={Boolean(errors.description)}
									{...field("description")}
								/>
								<Form.Text className="text-body-secondary">Entre 5 y 255 caracteres.</Form.Text>
								<Form.Control.Feedback type="invalid">
									{errors.description?.message}
								</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col xs={12} sm={6}>
							<Form.Group controlId="product-price">
								<Form.Label>Precio</Form.Label>
								<InputGroup hasValidation>
									<Form.Select
										id="product-currency"
										aria-label="Moneda"
										className="flex-grow-0 w-auto"
										{...field("currency")}
									>
										<option value="ARS">ARS</option>
										<option value="USD">USD</option>
									</Form.Select>
									<Form.Control
										inputMode="decimal"
										isInvalid={Boolean(errors.price)}
										{...field("price")}
									/>
									<Form.Control.Feedback type="invalid">{errors.price?.message}</Form.Control.Feedback>
								</InputGroup>
							</Form.Group>
						</Col>
						<Col xs={12} sm={6}>
							<Form.Group controlId="product-stock">
								<Form.Label>Stock</Form.Label>
								<Form.Control
									inputMode="numeric"
									isInvalid={Boolean(errors.stock)}
									{...field("stock")}
								/>
								<Form.Control.Feedback type="invalid">{errors.stock?.message}</Form.Control.Feedback>
							</Form.Group>
						</Col>
						<Col xs={12} sm={6}>
							<Form.Group controlId="product-category">
								<Form.Label>Categoría</Form.Label>
								<Form.Select
									isInvalid={Boolean(errors.category_id)}
									{...field("category_id")}
									onChange={(event) => {
										field("category_id").onChange(event);
										setValue("subcategory_id", null, { shouldDirty: true, shouldValidate: true });
									}}
								>
									<option value="">Elegí una categoría</option>
									{currentCategoryMissing && product && (
										<option value={currentCategoryId}>
											{productCategoryName(product) ?? "Categoría actual"} (inactiva)
										</option>
									)}
									{categoryOptions.map((category) => (
										<option key={category._id} value={category._id}>
											{category.name}
											{category.isActive ? "" : " (inactiva)"}
										</option>
									))}
								</Form.Select>
								<Form.Control.Feedback type="invalid">
									{errors.category_id?.message}
								</Form.Control.Feedback>
								{categoryOptions.length === 0 && (
									<Form.Text className="text-body-secondary">
										Primero creá una categoría activa en la pestaña Categorías.
									</Form.Text>
								)}
							</Form.Group>
						</Col>
						<Col xs={12} sm={6} className="d-flex align-items-end">
							<Form.Check
								type="switch"
								id="product-active"
								label="Visible en la tienda"
								{...field("active")}
							/>
						</Col>
						<Col xs={12}>
							<Form.Group controlId="product-subcategory">
								<Form.Label>Subcategoría</Form.Label>
								<Form.Select {...field("subcategory_id")} value={watchedValues.subcategory_id ?? ""}>
									<option value="">Sin subcategoría</option>
									{subcategoryOptions.map((category) => (
										<option key={category._id} value={category._id}>{category.name}</option>
									))}
								</Form.Select>
								<Form.Text className="text-body-secondary">
									Las compatibilidades de kits se configuran por subcategorías.
									{" "}
									<Link to={PATHS.adminKitCompatibility} target="_blank" rel="noreferrer">
										Administrar compatibilidades
									</Link>
								</Form.Text>
							</Form.Group>
						</Col>

						<Col xs={12}>
							<fieldset>
								<legend className="form-label fs-6 mb-2">
									Imágenes{" "}
									<span className="text-body-secondary small">
										({images.fields.length}/{MAX_IMAGES})
									</span>
								</legend>
								{images.fields.length > 0 && (
									<ul className="list-unstyled d-flex flex-wrap gap-2 mb-2">
										{images.fields.map((image, index) => (
											<li key={image.id} className="position-relative">
												<img
													src={image.url}
													alt={`Imagen ${index + 1}`}
													width={88}
													height={88}
													className="rounded border object-fit-cover bg-body-tertiary"
												/>
												<Button
													variant="danger"
													size="sm"
													className="position-absolute top-0 end-0 m-1 py-0 px-1 lh-1"
													aria-label={`Quitar imagen ${index + 1}`}
													disabled={uploadingImage || removeProductImage.isPending}
													onClick={() => void removeManagedImage(index, image.public_id, image.url)}
												>
													×
												</Button>
												{index === 0 && (
													<span className="badge text-bg-dark position-absolute bottom-0 start-0 m-1">
														Principal
													</span>
												)}
											</li>
										))}
									</ul>
								)}
								<InputGroup hasValidation>
									<Form.Control
										type="url"
										placeholder="https://…"
										aria-label="URL de la imagen"
										value={newImageUrl}
										isInvalid={Boolean(imageError)}
										disabled={images.fields.length >= MAX_IMAGES}
										onChange={(event) => {
											setNewImageUrl(event.target.value);
											setImageError(null);
										}}
										onKeyDown={(event) => {
											if (event.key === "Enter") {
												event.preventDefault();
												addImage();
											}
										}}
									/>
									<Button
										variant="outline-primary"
										onClick={addImage}
										disabled={images.fields.length >= MAX_IMAGES}
									>
										Agregar
									</Button>
									<Form.Control.Feedback type="invalid">{imageError}</Form.Control.Feedback>
								</InputGroup>
								{isEdit && (
									<Form.Group controlId="product-image-upload" className="mt-3">
										<Form.Label>Subir imagen al almacenamiento</Form.Label>
										<Form.Control
											type="file"
											accept="image/jpeg,image/png,image/webp"
											disabled={uploadingImage || images.fields.length >= MAX_IMAGES}
											onChange={(event) => {
												const input = event.currentTarget as HTMLInputElement;
												void handleImageFile(input.files?.[0]);
												input.value = "";
											}}
										/>
										<Form.Text className="text-body-secondary">
											JPG, PNG o WEBP. Máximo 5 MB. La imagen se guarda inmediatamente.
										</Form.Text>
									</Form.Group>
								)}
								<Form.Text className="text-body-secondary">
									Las URL externas siguen disponibles. La primera imagen es la principal.
								</Form.Text>
							</fieldset>
						</Col>
					</Row>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={isSubmitting}>
						Cancelar
					</Button>
					<Button type="submit" variant="primary" disabled={isSubmitting}>
						{isSubmitting && <Spinner size="sm" className="me-2" aria-hidden="true" />}
						{isEdit ? "Guardar cambios" : "Crear producto"}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
