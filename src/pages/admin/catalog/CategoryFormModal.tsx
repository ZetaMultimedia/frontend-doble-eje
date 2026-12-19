import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Alert, Button, Form, Modal, Spinner } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/errors";
import { useCreateCategory, useUpdateCategory } from "@/api/hooks/useCategories";
import type { Category, CategoryInput } from "@/api/types";

// Same rules as the backend (POST/PATCH /api/categories).
const categorySchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "El nombre debe tener entre 2 y 50 caracteres")
		.max(50, "El nombre debe tener entre 2 y 50 caracteres"),
	description: z.string().trim().max(255, "La descripción puede tener hasta 255 caracteres"),
	isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;
type FormField = keyof CategoryFormValues;
const FORM_FIELDS: FormField[] = ["name", "description", "isActive"];

interface CategoryFormModalProps {
	// undefined: create a new category.
	category?: Category;
	onClose: () => void;
	onSaved: (message: string) => void;
}

// Mount it only while open (with a key per category) so it starts clean.
export function CategoryFormModal({ category, onClose, onSaved }: CategoryFormModalProps) {
	const createCategory = useCreateCategory();
	const updateCategory = useUpdateCategory();
	const [formError, setFormError] = useState<string | null>(null);

	const {
		register: field,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting, dirtyFields },
	} = useForm<CategoryFormValues>({
		resolver: zodResolver(categorySchema),
		mode: "onTouched",
		defaultValues: {
			name: category?.name ?? "",
			description: category?.description ?? "",
			isActive: category?.isActive ?? true,
		},
	});

	const onSubmit = handleSubmit(async (values) => {
		setFormError(null);
		try {
			if (category) {
				const changes: Partial<CategoryInput> = {};
				for (const name of FORM_FIELDS) {
					if (dirtyFields[name]) Object.assign(changes, { [name]: values[name] });
				}
				if (Object.keys(changes).length === 0) {
					onClose();
					return;
				}
				await updateCategory.mutateAsync({ id: category._id, changes });
				onSaved(`Guardaste los cambios de la categoría "${values.name}".`);
			} else {
				await createCategory.mutateAsync(values);
				onSaved(`Creaste la categoría "${values.name}".`);
			}
		} catch (error) {
			if (!(error instanceof ApiError) || error.isNetworkError) {
				setFormError("No pudimos conectar con el servidor. Probá de nuevo en un momento.");
				return;
			}
			if (error.status === 409) {
				setError("name", { message: "Ya existe una categoría con ese nombre" });
				return;
			}
			let shown = false;
			for (const [name, message] of Object.entries(error.fieldErrors)) {
				if ((FORM_FIELDS as string[]).includes(name)) {
					setError(name as FormField, { message });
					shown = true;
				}
			}
			if (!shown) setFormError(error.message);
		}
	});

	return (
		<Modal show onHide={isSubmitting ? undefined : onClose} backdrop="static" aria-labelledby="category-form-title">
			<Form noValidate onSubmit={onSubmit}>
				<Modal.Header closeButton={!isSubmitting}>
					<Modal.Title id="category-form-title" as="h2" className="h5">
						{category ? "Editar categoría" : "Nueva categoría"}
					</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{formError && (
						<Alert variant="danger" role="alert">
							{formError}
						</Alert>
					)}
					<Form.Group controlId="category-name" className="mb-3">
						<Form.Label>Nombre</Form.Label>
						<Form.Control maxLength={50} isInvalid={Boolean(errors.name)} {...field("name")} />
						<Form.Control.Feedback type="invalid">{errors.name?.message}</Form.Control.Feedback>
					</Form.Group>
					<Form.Group controlId="category-description" className="mb-3">
						<Form.Label>
							Descripción <span className="text-body-secondary small">(opcional)</span>
						</Form.Label>
						<Form.Control
							as="textarea"
							rows={3}
							maxLength={255}
							isInvalid={Boolean(errors.description)}
							{...field("description")}
						/>
						<Form.Control.Feedback type="invalid">{errors.description?.message}</Form.Control.Feedback>
					</Form.Group>
					<Form.Check
						type="switch"
						id="category-active"
						label="Activa (se puede usar en productos y se ve en la tienda)"
						{...field("isActive")}
					/>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={onClose} disabled={isSubmitting}>
						Cancelar
					</Button>
					<Button type="submit" variant="primary" disabled={isSubmitting}>
						{isSubmitting && <Spinner size="sm" className="me-2" aria-hidden="true" />}
						{category ? "Guardar cambios" : "Crear categoría"}
					</Button>
				</Modal.Footer>
			</Form>
		</Modal>
	);
}
