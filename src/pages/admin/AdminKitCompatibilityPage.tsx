import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Container, Form, Modal, Nav, Spinner } from "react-bootstrap";
import { useCategories, useCreateCategory, useDeleteCategory, useUpdateCategory } from "@/api/hooks/useCategories";
import { useAdminKits, useSaveAdminKit } from "@/api/hooks/useAdminKits";
import type { Category } from "@/api/types";
import type { AdminKit, KitInput } from "@/api/services/kits.service";
import { useAuthStore } from "@/store/auth.store";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { adminDrafts } from "@/utils/adminDrafts";

const idsOf = (values: (string | Pick<Category, "_id" | "name">)[] = []) =>
	values.map((value) => typeof value === "string" ? value : value._id);
const parentIdOf = (category: Category) =>
	typeof category.parent_id === "object" && category.parent_id ? category.parent_id._id : category.parent_id ?? null;
const ruleKey = (kit: AdminKit) => idsOf(kit.compatibility.allowedSubcategoryIds).sort().join(",");

export function AdminKitCompatibilityPage() {
	const adminId = useAuthStore((state) => state.user?.id ?? "anonymous");
	const kits = useAdminKits();
	const categories = useCategories({ includeInactive: true });
	const save = useSaveAdminKit();
	const [editing, setEditing] = useState<AdminKit | null>(null);
	const [formOpen, setFormOpen] = useState(false);
	const [name, setName] = useState("");
	const [selected, setSelected] = useState<string[]>([]);
	const [compatibilityAnchor, setCompatibilityAnchor] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [tab, setTab] = useState<"rules" | "subcategories">("rules");
	const [subcategoryEditing, setSubcategoryEditing] = useState<Category | null>(null);
	const [subcategoryName, setSubcategoryName] = useState("");
	const [subcategoryDescription, setSubcategoryDescription] = useState("");
	const [subcategoryParent, setSubcategoryParent] = useState("");
	const [subcategoryActive, setSubcategoryActive] = useState(true);
	const [subcategoryToDelete, setSubcategoryToDelete] = useState<Category | null>(null);
	const [deletePassword, setDeletePassword] = useState("");
	const [draftRestored, setDraftRestored] = useState(false);
	const createCategory = useCreateCategory();
	const updateCategory = useUpdateCategory();
	const deleteCategory = useDeleteCategory();
	const draftId = tab === "rules" ? `rule:${editing?._id ?? "new"}` : `category:${subcategoryEditing?._id ?? "new"}`;
	const draftPayload = useDebouncedValue(JSON.stringify({
		name,
		selected,
		subcategoryName,
		subcategoryDescription,
		subcategoryParent,
		subcategoryActive,
	}), 700);

	useEffect(() => {
		if (!formOpen && !subcategoryEditing) return;
		adminDrafts.compatibility.write(adminId, draftId, JSON.parse(draftPayload));
	}, [adminId, draftId, draftPayload, formOpen, subcategoryEditing]);

	const subcategories = useMemo(
		() => (categories.data ?? []).filter((category) => category.isActive && category.parent_id),
		[categories.data],
	);
	const allSubcategories = useMemo(
		() => (categories.data ?? []).filter((category) => category.parent_id),
		[categories.data],
	);
	const parentCategories = useMemo(
		() => (categories.data ?? []).filter((category) => category.isActive && !category.parent_id),
		[categories.data],
	);
	const conflictingRules = useMemo(() => {
		const active = (kits.data ?? []).filter((kit) => kit.active);
		const owners = new Map<string, Map<string, string[]>>();
		for (const kit of active) {
			for (const id of idsOf(kit.compatibility.allowedSubcategoryIds)) {
				const rules = owners.get(id) ?? new Map<string, string[]>();
				rules.set(ruleKey(kit), [...(rules.get(ruleKey(kit)) ?? []), kit.name]);
				owners.set(id, rules);
			}
		}
		return [...owners.entries()].filter(([, rules]) => rules.size > 1);
	}, [kits.data]);

	const start = (kit?: AdminKit) => {
		setEditing(kit ?? null);
		setCompatibilityAnchor(null);
		setFormOpen(true);
		const draft = adminDrafts.compatibility.read<{ name: string; selected: string[] }>(
			adminId,
			`rule:${kit?._id ?? "new"}`,
		);
		setName(draft?.values.name ?? kit?.name ?? "");
		setSelected(draft?.values.selected ?? idsOf(kit?.compatibility.allowedSubcategoryIds));
		setError(null);
		setDraftRestored(Boolean(draft));
	};

	const startSubcategoryCompatibility = (category: Category) => {
		const matching = (kits.data ?? []).filter(
			(kit) => kit.active && idsOf(kit.compatibility.allowedSubcategoryIds).includes(category._id),
		);
		const rule = matching[0];
		const hasConflictingRules = new Set(matching.map(ruleKey)).size > 1;
		setTab("rules");
		setFormOpen(true);
		setEditing(rule ?? null);
		setCompatibilityAnchor(category._id);
		setName(rule?.name ?? `Compatibilidad: ${category.name}`);
		setSelected([...new Set([category._id, ...idsOf(rule?.compatibility.allowedSubcategoryIds)])]);
		setError(
			hasConflictingRules
				? `"${category.name}" tiene reglas activas en conflicto. Revisá las selecciones antes de guardar.`
				: null,
		);
	};

	const submit = async () => {
		const nextSelected = compatibilityAnchor ? [...new Set([compatibilityAnchor, ...selected])] : selected;
		if (!name.trim() || nextSelected.length === 0) {
			setError("Ingresá un nombre y seleccioná al menos una subcategoría.");
			return;
		}
		try {
			const input: KitInput = {
				name: name.trim(),
				compatibility: {
					requiredSubcategoryIds: [],
					allowedSubcategoryIds: nextSelected,
				},
				active: editing?.active ?? true,
			};
			await save.mutateAsync({ id: editing?._id, input });
			adminDrafts.compatibility.clear(adminId, draftId);
			setFormOpen(false);
			setEditing(null);
			setName("");
			setSelected([]);
		} catch {
			setError("No se pudo guardar la compatibilidad. Verificá las subcategorías.");
		}
	};

	const startSubcategory = (category?: Category) => {
		setSubcategoryEditing(category ?? null);
		const draft = adminDrafts.compatibility.read<{
			subcategoryName: string;
			subcategoryDescription: string;
			subcategoryParent: string;
			subcategoryActive: boolean;
		}>(adminId, `category:${category?._id ?? "new"}`);
		setSubcategoryName(draft?.values.subcategoryName ?? category?.name ?? "");
		setSubcategoryDescription(draft?.values.subcategoryDescription ?? category?.description ?? "");
		setSubcategoryParent(
			draft?.values.subcategoryParent ??
				(category ? parentIdOf(category) ?? "" : parentCategories[0]?._id ?? ""),
		);
		setSubcategoryActive(draft?.values.subcategoryActive ?? category?.isActive ?? true);
		setError(null);
		setDraftRestored(Boolean(draft));
	};

	const submitSubcategory = async () => {
		const editingParent = subcategoryEditing && !parentIdOf(subcategoryEditing);
		if (!subcategoryName.trim() || (!subcategoryParent && !editingParent)) {
			setError("Ingresá un nombre y elegí una categoría padre.");
			return;
		}
		try {
			const input = {
				name: subcategoryName.trim(),
				description: subcategoryDescription.trim(),
				parent_id: subcategoryParent || null,
				isActive: subcategoryActive,
			};
			if (subcategoryEditing) {
				await updateCategory.mutateAsync({ id: subcategoryEditing._id, changes: input });
			} else {
				await createCategory.mutateAsync(input);
			}
			adminDrafts.compatibility.clear(adminId, draftId);
			setSubcategoryEditing(null);
			setSubcategoryName("");
			setSubcategoryDescription("");
			setError(null);
		} catch {
			setError("No se pudo guardar la subcategoría. Verificá el nombre y la categoría padre.");
		}
	};

	const confirmDeleteSubcategory = async () => {
		if (!subcategoryToDelete || !deletePassword) return;
		try {
			await deleteCategory.mutateAsync({ id: subcategoryToDelete._id, password: deletePassword });
			setSubcategoryToDelete(null);
			setDeletePassword("");
			setError(null);
		} catch {
			setError("No se pudo eliminar la subcategoría. Si tiene productos, desactivala en lugar de eliminarla.");
		}
	};

	return (
		<Container className="py-4">
			<div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
				<div>
					<p className="small fw-bold text-uppercase text-danger mb-2">Catálogo / Kits</p>
					<h1 className="h2 mb-1">Compatibilidades de kits</h1>
					<p className="text-body-secondary mb-0">Definí reglas compartidas por subcategoría.</p>
				</div>
				<Button onClick={() => tab === "rules" ? start() : startSubcategory()}>
					{tab === "rules" ? "Nueva compatibilidad" : "Nueva subcategoría"}
				</Button>
			</div>
			{error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}
			{draftRestored && (
				<Alert variant="info" dismissible onClose={() => setDraftRestored(false)}>
					Se restauró un borrador local de este formulario.
				</Alert>
			)}
			{conflictingRules.length > 0 && (
				<Alert variant="warning">
					Hay subcategorías presentes en más de una regla. Revisá los solapamientos antes de guardar cambios.
				</Alert>
			)}
			<Nav variant="tabs" activeKey={tab} onSelect={(key) => setTab(key as "rules" | "subcategories")} className="mb-4">
				<Nav.Item><Nav.Link eventKey="rules">Reglas de compatibilidad</Nav.Link></Nav.Item>
				<Nav.Item><Nav.Link eventKey="subcategories">Subcategorías</Nav.Link></Nav.Item>
			</Nav>
			{kits.isPending || categories.isPending ? <Spinner animation="border" role="status" /> : (
				tab === "rules" ? <div className="d-grid gap-3">
					{(kits.data ?? []).map((kit) => (
						<Card key={kit._id} className={!kit.active ? "opacity-50" : undefined}>
							<Card.Body className="d-flex flex-wrap justify-content-between gap-3">
								<div>
									<h2 className="h5 mb-1">{kit.name}</h2>
									<div className="d-flex flex-wrap gap-2">
										{idsOf(kit.compatibility.allowedSubcategoryIds).map((id) => {
											const category = subcategories.find((item) => item._id === id);
											return <Badge bg="secondary" key={id}>{category?.name ?? id}</Badge>;
										})}
									</div>
								</div>
								<Button size="sm" variant="outline-primary" onClick={() => start(kit)}>Editar</Button>
							</Card.Body>
						</Card>
					))}
					{!kits.data?.length && <Alert variant="light">Todavía no hay reglas de compatibilidad.</Alert>}
				</div> : (
					<div className="d-grid gap-3">
						<Card>
							<Card.Body>
								<h2 className="h5">
									{subcategoryEditing ? parentIdOf(subcategoryEditing) ? "Editar subcategoría" : "Editar categoría" : "Nueva subcategoría"}
								</h2>
								<Form.Group className="mb-3">
									<Form.Label>Nombre</Form.Label>
									<Form.Control value={subcategoryName} onChange={(event) => setSubcategoryName(event.target.value)} />
								</Form.Group>
								<Form.Group className="mb-3">
									<Form.Label>Categoría padre</Form.Label>
									<Form.Select value={subcategoryParent} onChange={(event) => setSubcategoryParent(event.target.value)}>
										<option value="">{subcategoryEditing && !parentIdOf(subcategoryEditing) ? "Categoría raíz" : "Seleccioná una categoría"}</option>
										{parentCategories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
									</Form.Select>
								</Form.Group>
								<Form.Group className="mb-3">
									<Form.Label>Descripción</Form.Label>
									<Form.Control value={subcategoryDescription} onChange={(event) => setSubcategoryDescription(event.target.value)} />
								</Form.Group>
								<Form.Check
									className="mb-3"
									label="Subcategoría activa"
									checked={subcategoryActive}
									onChange={(event) => setSubcategoryActive(event.target.checked)}
								/>
								<div className="d-flex gap-2">
									<Button onClick={() => void submitSubcategory()} disabled={createCategory.isPending || updateCategory.isPending}>
										{subcategoryEditing ? "Guardar cambios" : "Crear subcategoría"}
									</Button>
									{subcategoryEditing && <Button variant="outline-secondary" onClick={() => startSubcategory()}>Cancelar edición</Button>}
								</div>
							</Card.Body>
						</Card>
						{parentCategories.map((category) => (
							<Button
								key={category._id}
								variant="link"
								className="text-start fw-semibold px-0"
								onClick={() => startSubcategory(category)}
							>
								{category.name}
							</Button>
						))}
						{!allSubcategories.length && <Alert variant="light">Todavía no hay subcategorías.</Alert>}
						{allSubcategories.map((category) => (
							<Card key={category._id} className={!category.isActive ? "opacity-50" : undefined}>
								<Card.Body className="d-flex flex-wrap justify-content-between align-items-center gap-3">
									<div>
										<Button variant="link" className="p-0 text-start fw-semibold" onClick={() => startSubcategory(category)}>
											{category.name}
										</Button>
										<div className="small text-body-secondary">
											{parentCategories.find((parent) => parent._id === category.parent_id)?.name ?? "Categoría sin padre"}
											{category.description ? ` · ${category.description}` : ""}
										</div>
									</div>
									<div className="d-flex gap-2">
										<Button size="sm" variant="outline-secondary" onClick={() => startSubcategoryCompatibility(category)}>
											Compatibilidad
										</Button>
										<Button size="sm" variant="outline-primary" onClick={() => startSubcategory(category)}>Editar</Button>
										<Button size="sm" variant="outline-danger" onClick={() => { setSubcategoryToDelete(category); setDeletePassword(""); }}>Eliminar</Button>
									</div>
								</Card.Body>
							</Card>
						))}
					</div>
				)
			)}
			{formOpen && tab === "rules" && (
				<Card className="mt-4">
					<Card.Body>
						<h2 className="h5">{editing ? "Editar compatibilidad" : "Nueva compatibilidad"}</h2>
						<Form.Group className="mb-3">
							<Form.Label>Nombre de la regla</Form.Label>
							<Form.Control value={name} onChange={(event) => setName(event.target.value)} />
						</Form.Group>
						<Form.Label>Subcategorías compatibles</Form.Label>
						<div className="d-grid gap-2 mb-3">
							{subcategories.map((category) => (
								<Form.Check
									key={category._id}
									type="checkbox"
									label={category.name}
									checked={selected.includes(category._id)}
									onChange={() => setSelected((current) => current.includes(category._id)
										? current.filter((id) => id !== category._id)
										: [...current, category._id])}
								/>
							))}
						</div>
						<div className="d-flex gap-2">
							<Button onClick={() => void submit()} disabled={save.isPending}>Guardar</Button>
							<Button variant="outline-secondary" onClick={() => setFormOpen(false)}>Cancelar</Button>
						</div>
					</Card.Body>
				</Card>
			)}
			<Modal show={Boolean(subcategoryToDelete)} onHide={() => setSubcategoryToDelete(null)} centered>
				<Modal.Header closeButton><Modal.Title>Eliminar subcategoría</Modal.Title></Modal.Header>
				<Modal.Body>
					<p>Esta acción es destructiva y requiere tu contraseña.</p>
					<Form.Control
						type="password"
						placeholder="Contraseña actual"
						value={deletePassword}
						onChange={(event) => setDeletePassword(event.target.value)}
						autoComplete="current-password"
					/>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="outline-secondary" onClick={() => setSubcategoryToDelete(null)}>Cancelar</Button>
					<Button variant="danger" onClick={() => void confirmDeleteSubcategory()} disabled={!deletePassword || deleteCategory.isPending}>
						Eliminar definitivamente
					</Button>
				</Modal.Footer>
			</Modal>
		</Container>
	);
}
