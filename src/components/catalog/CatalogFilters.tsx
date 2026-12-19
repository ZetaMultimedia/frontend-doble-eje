import { Button, Col, Form, Row } from "react-bootstrap";
import type { Category } from "@/api/types";

interface CatalogFiltersProps {
	search: string;
	category: string;
	categories: Category[];
	onSearchChange: (value: string) => void;
	onCategoryChange: (value: string) => void;
	onClear: () => void;
}

export function CatalogFilters({
	search,
	category,
	categories,
	onSearchChange,
	onCategoryChange,
	onClear,
}: CatalogFiltersProps) {
	const hasFilters = Boolean(search.trim() || category);

	return (
		<Row className="catalog-filters g-3 align-items-end">
			<Col xs={12} md={6}>
				<Form.Group controlId="catalog-search">
					<Form.Label className="small fw-semibold">Buscar productos</Form.Label>
					<Form.Control
						type="search"
						placeholder="Ej. taladro, mecha, llave…"
						value={search}
						maxLength={100}
						onChange={(event) => onSearchChange(event.target.value)}
					/>
				</Form.Group>
			</Col>
			<Col xs={12} sm={8} md={4}>
				<Form.Group controlId="catalog-category">
					<Form.Label className="small fw-semibold">Categoría</Form.Label>
					<Form.Select value={category} onChange={(event) => onCategoryChange(event.target.value)}>
						<option value="">Todas las categorías</option>
						{categories.map((item) => (
							<option key={item._id} value={item._id}>
								{item.name}
							</option>
						))}
					</Form.Select>
				</Form.Group>
			</Col>
			<Col xs={12} sm={4} md={2} className="d-grid">
				<Button variant="outline-secondary" disabled={!hasFilters} onClick={onClear}>
					Limpiar
				</Button>
			</Col>
		</Row>
	);
}
