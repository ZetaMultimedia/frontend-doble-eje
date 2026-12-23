type AdminActionIconKind = "coupon" | "feature" | "visibility" | "duplicate" | "edit" | "view" | "delete";

const SYMBOLS: Record<AdminActionIconKind, string> = {
	coupon: "%",
	feature: "★",
	visibility: "◉",
	duplicate: "⧉",
	edit: "✎",
	view: "⌕",
	delete: "♲",
};

export function AdminActionIcon({ kind }: { kind: AdminActionIconKind }) {
	return <span className={`admin-action-icon admin-action-icon--${kind}`} aria-hidden="true">{SYMBOLS[kind]}</span>;
}
