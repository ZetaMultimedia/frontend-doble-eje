import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Container, Form, Spinner } from "react-bootstrap";
import { useCategories } from "@/api/hooks/useCategories";
import { useAdminKits, useSaveAdminKit } from "@/api/hooks/useAdminKits";
import type { Category } from "@/api/types";
import type { AdminKit, KitInput } from "@/api/services/kits.service";

const idsOf = (values: (string | Pick<Category, "_id" | "name">)[] = []) =>
	values.map((value) => typeof value === "string" ? value : value._id);

export function AdminKitCompatibilityPage() {
	const kits = useAdminKits();
	const categories = useCategories();
	const save = useSaveAdminKit();
	const [editing, setEditing] = useState<AdminKit | null>(null);
	const [formOpen, setFormOpen] = useState(false);
	const [name, setName] = useState("");
	const [selected, setSelected] = useState<string[]>([]);
	const [error, setError] = useState<string | null>(null);

	const subcategories = useMemo(
		() => (categories.data ?? []).filter((category) => category.isActive && category.parent_id),
		[categories.data],
	);
	const conflictingRules = useMemo(() => {
		const active = (kits.data ?? []).filter((kit) => kit.active);
		const owners = new Map<string, string[]>();
		for (const kit of active) {
			for (const id of idsOf(kit.compatibility.allowedSubcategoryIds)) {
				owners.set(id, [...(owners.get(id) ?? []), kit.name]);
			}
		}
		return [...owners.entries()].filter(([, names]) => names.length > 1);
	}, [kits.data]);

	const start = (kit?: AdminKit) => {
		setEditing(kit ?? null);
		setFormOpen(true);
		setName(kit?.name ?? "");
		setSelected(idsOf(kit?.compatibility.allowedSubcategoryIds));
		setError(null);
	};

	const submit = async () => {
		if (!name.trim() || selected.length === 0) {
			setError("Ingresá un nombre y seleccioná al menos una subcategoría.");
			return;
		}
		try {
			const input: KitInput = {
				name: name.trim(),
				compatibility: {
					requiredSubcategoryIds: [],
					allowedSubcategoryIds: selected,
				},
				active: editing?.active ?? true,
			};
			await save.mutateAsync({ id: editing?._id, input });
			setFormOpen(false);
			setEditing(null);
			setName("");
			setSelected([]);
		} catch {
			setError("No se pudo guardar la compatibilidad. Verificá las subcategorías.");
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
				<Button onClick={() => start()}>Nueva compatibilidad</Button>
			</div>
			{error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}
			{conflictingRules.length > 0 && (
				<Alert variant="warning">
					Hay subcategorías presentes en más de una regla. Revisá los solapamientos antes de guardar cambios.
				</Alert>
			)}
			{kits.isPending || categories.isPending ? <Spinner animation="border" role="status" /> : (
				<div className="d-grid gap-3">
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
				</div>
			)}
			{formOpen && (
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
		</Container>
	);
}
