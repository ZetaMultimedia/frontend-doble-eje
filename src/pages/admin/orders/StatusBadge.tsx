import { Badge } from "react-bootstrap";
import type { OrderStatus } from "@/api/types";
import { orderStatusInfo } from "@/utils/orderStatus";

export function StatusBadge({ status }: { status: OrderStatus }) {
	const info = orderStatusInfo(status);
	return (
		<Badge bg={info.bg} text={info.text}>
			{info.label}
		</Badge>
	);
}