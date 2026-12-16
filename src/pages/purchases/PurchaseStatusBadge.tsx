import { Badge } from "react-bootstrap";
import type { OrderStatus } from "@/api/types";
import { PURCHASE_STATUS } from "./purchaseUtils";

export function PurchaseStatusBadge({ status }: { status: OrderStatus }) {
	const config = PURCHASE_STATUS[status];
	return (
		<Badge bg={config.bg} text={config.text}>
			{config.label}
		</Badge>
	);
}
