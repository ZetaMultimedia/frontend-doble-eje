import { Button, ButtonGroup } from "react-bootstrap";

export interface AdminToolbarAction {
	label: string;
	variant?:
		| "primary"
		| "secondary"
		| "danger"
		| "outline-primary"
		| "outline-secondary"
		| "outline-danger"
		| "outline-success"
		| "outline-warning"
		| "outline-info";
	onClick: () => void;
	disabled?: boolean;
}

interface AdminActionToolbarProps {
	selectedCount: number;
	actions: AdminToolbarAction[];
	onClear: () => void;
}

export function AdminActionToolbar({ selectedCount, actions, onClear }: AdminActionToolbarProps) {
	if (selectedCount === 0) return null;

	return (
		<div className="admin-action-toolbar d-flex flex-wrap align-items-center gap-2 mb-3" role="toolbar" aria-label="Acciones masivas">
			<span className="small text-body-secondary" aria-live="polite">
				{selectedCount} seleccionados
			</span>
			<ButtonGroup size="sm" aria-label="Acciones sobre seleccionados">
				{actions.map((action) => (
					<Button key={action.label} variant={action.variant ?? "outline-secondary"} onClick={action.onClick} disabled={action.disabled}>
						{action.label}
					</Button>
				))}
			</ButtonGroup>
			<Button size="sm" variant="link" onClick={onClear}>
				Limpiar selección
			</Button>
		</div>
	);
}
