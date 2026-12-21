import { Badge } from "react-bootstrap";
import type { OrderStatus } from "@/api/types";
import { orderStatusInfo } from "@/utils/orderStatus";

export function PurchaseStatusBadge({ status }: { status: OrderStatus }) {
	const config = orderStatusInfo(status);
	return (
		<Badge
			bg={config.bg}
			text={config.text}
			className={`purchase-status-badge purchase-status-badge--${status.toLowerCase()}`}
		>
			<span className="purchase-status-badge__dot" aria-hidden="true" />
			{config.label}
		</Badge>
	);
}
