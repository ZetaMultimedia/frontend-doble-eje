import { Badge } from "react-bootstrap";
import type { OrderStatus } from "@/api/types";
import { PURCHASE_STATUS } from "./purchaseUtils";

const STATUS_CLASS: Record<OrderStatus, string> = {
	PENDING: "purchase-status-badge--pending",
	PAID: "purchase-status-badge--paid",
	CANCELLED: "purchase-status-badge--cancelled",
};

export function PurchaseStatusBadge({ status }: { status: OrderStatus }) {
	const config = PURCHASE_STATUS[status];
	return (
		<Badge bg={config.bg} text={config.text} className={`purchase-status-badge ${STATUS_CLASS[status]}`}>
			<span className="purchase-status-badge__dot" aria-hidden="true" />
			{config.label}
		</Badge>
	);
}
