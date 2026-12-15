import { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { useCreateManualOrder } from "@/api/hooks/useOrders";
import { useProducts } from "@/api/hooks/useProducts";

export function ManualOrderModal({ onClose }: { onClose: () => void }) {
	const [search, setSearch] = useState("");
	const [name, setName] = useState("");
	const [mail, setMail] = useState("");
	const [lines, setLines] = useState<{ id: string; name: string; stock: number; quantity: number }[]>([]);
	const products = useProducts({ search: search.trim() || undefined, limit: 50, sort: "name" });
	const create = useCreateManualOrder();
	const valid = lines.length > 0 && lines.every((l) => Number.isInteger(l.quantity) && l.quantity >= 1 && l.quantity <= l.stock);

	const add = (id: string) => {
		const product = products.data?.items.find((p) => p._id === id);
		if (product && !lines.some((l) => l.id === id)) {
			setLines([...lines, { id, name: product.name, stock: product.stock, quantity: 1 }]);
		}
	};
	const save = () =>
		create.mutate(
			{
				items: lines.map((l) => ({ product_id: l.id, quantity: l.quantity })),
				customer_name: name.trim() || undefined,
				customer_email: mail.trim() || undefined,
			},
			{ onSuccess: onClose },
		);

	return (
		<Modal show onHide={create.isPending ? undefined : onClose} backdrop="static">
			<Modal.Header closeButton><Modal.Title className="h5">Cargar pedido manual</Modal.Title></Modal.Header>
			<Modal.Body>
				{create.isError && <Alert variant="danger">{create.error.message}</Alert>}
				<Form.Control className="mb-2" aria-label="Nombre del cliente" placeholder="Nombre del cliente" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
				<Form.Control className="mb-3" type="email" aria-label="Email de cliente registrado" placeholder="Email, si tiene cuenta (opcional)" value={mail} onChange={(e) => setMail(e.target.value)} />
				<Form.Control className="mb-2" type="search" aria-label="Buscar producto" placeholder="Buscar producto" value={search} onChange={(e) => setSearch(e.target.value)} />
				<Form.Select className="mb-3" aria-label="Agregar producto" value="" onChange={(e) => add(e.target.value)}>
					<option value="">{products.isPending ? "Cargando productos…" : "Agregar producto"}</option>
					{products.data?.items.map((p) => (
						<option key={p._id} value={p._id} disabled={p.stock === 0}>{p.name} (stock: {p.stock})</option>
					))}
				</Form.Select>
				{products.isError && <Alert variant="danger">No pudimos cargar los productos.</Alert>}
				{lines.length === 0 && <p className="text-body-secondary">Agregá al menos un producto.</p>}
				{lines.map((line) => (
					<div key={line.id} className="d-flex align-items-center gap-2 mb-2">
						<span className="me-auto">{line.name}</span>
						<Form.Control
							type="number" min={1} max={line.stock} style={{ width: 90 }} aria-label={`Cantidad de ${line.name}`}
							isInvalid={line.quantity < 1 || line.quantity > line.stock}
							value={line.quantity || ""}
							onChange={(e) => setLines(lines.map((l) => (l.id === line.id ? { ...l, quantity: Number(e.target.value) } : l)))}
						/>
						<Button size="sm" variant="outline-danger" onClick={() => setLines(lines.filter((l) => l.id !== line.id))}>Quitar</Button>
					</div>
				))}
			</Modal.Body>
			<Modal.Footer>
				<Button disabled={!valid || create.isPending} onClick={save}>Guardar pedido</Button>
			</Modal.Footer>
		</Modal>
	);
}